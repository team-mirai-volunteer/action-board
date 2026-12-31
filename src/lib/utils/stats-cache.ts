import { unstable_cache } from "next/cache";

const HOUR_MS = 60 * 60 * 1000;

/** 動画統計のキャッシュ秒数（元データの同期は1日1回） */
export const VIDEO_STATS_REVALIDATE_SECONDS = 60 * 60;

/** アクション統計のキャッシュ秒数 */
export const ACTION_STATS_REVALIDATE_SECONDS = 30 * 60;

/**
 * 日時を1時間単位に切り捨てる。
 * 「過去30日」などの開始日は現在時刻のミリ秒を含むため、
 * そのままではキャッシュキーが毎回変わってしまう。
 */
export function floorToHour(date: Date): Date {
  return new Date(Math.floor(date.getTime() / HOUR_MS) * HOUR_MS);
}

/**
 * 統計取得関数をキャッシュ付きにする。
 *
 * fetcher は失敗時に例外を投げること。例外はキャッシュされないため、
 * 一時的なDBエラーの空データが残り続けることを防げる。
 * 失敗時、呼び出し元には fallback を返す。
 */
export function withStatsCache<Args extends unknown[], Result>(
  fetcher: (...args: Args) => Promise<Result>,
  options: { key: string; revalidate: number; fallback: Result },
): (...args: Args) => Promise<Result> {
  const cachedFetcher = unstable_cache(fetcher, [options.key], {
    revalidate: options.revalidate,
  });

  return async (...args) => {
    const normalizedArgs = args.map((arg) =>
      arg instanceof Date ? floorToHour(arg) : arg,
    ) as Args;

    try {
      return await cachedFetcher(...normalizedArgs);
    } catch (error) {
      console.error(`Failed to fetch stats (${options.key}):`, error);
      return options.fallback;
    }
  };
}
