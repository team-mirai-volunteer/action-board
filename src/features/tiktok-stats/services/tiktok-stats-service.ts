import "server-only";

import { createAdminClient } from "@/lib/supabase/adminClient";
import { getJstRecentDates, toJstDateString } from "@/lib/utils/date-utils";
import {
  calculateDailyViewsIncrease,
  type VideoStatsRecord,
} from "@/lib/utils/stats-calculator";
import type {
  OverallStatsHistoryItem,
  SortType,
  StatsSummary,
  TikTokVideoWithStats,
  VideoCountByDateItem,
} from "../types";
import {
  countVideosByDate,
  generateDateRange,
  getLatestStats,
  mapVideoToWithStats,
} from "../utils/stats-utils";

/**
 * TikTok動画一覧を最新統計付きで取得する
 * @param limit - 取得件数
 * @param offset - オフセット
 * @param sortBy - ソート順
 * @param startDate - 開始日（オプション）
 * @param endDate - 終了日（オプション）
 * @returns 動画一覧
 */
export async function getTikTokVideosWithStats(
  limit: number,
  offset: number,
  sortBy: SortType,
  startDate?: Date,
  endDate?: Date,
): Promise<TikTokVideoWithStats[]> {
  const supabase = await createAdminClient();

  let query = supabase
    .from("tiktok_videos")
    .select(
      `
      *,
      tiktok_video_stats(
        view_count,
        like_count,
        comment_count,
        share_count,
        recorded_at
      )
    `,
    )
    .eq("is_active", true);

  if (startDate) {
    query = query.gte("published_at", startDate.toISOString());
  }
  if (endDate) {
    const endOfDay = new Date(endDate);
    endOfDay.setDate(endOfDay.getDate() + 1);
    query = query.lt("published_at", endOfDay.toISOString());
  }

  // 統計は最新の1件だけ取得する（全履歴を読むとDisk IOが大きいため）
  const { data: videos, error } = await query
    .order("published_at", { ascending: false })
    .order("recorded_at", {
      referencedTable: "tiktok_video_stats",
      ascending: false,
    })
    .limit(1, { referencedTable: "tiktok_video_stats" });

  if (error) {
    throw new Error(`Failed to fetch TikTok videos: ${error.message}`);
  }

  const videosWithStats: TikTokVideoWithStats[] = (videos || []).map((video) =>
    mapVideoToWithStats(
      video as unknown as Record<string, unknown> & {
        tiktok_video_stats: Array<{
          view_count: number | null;
          like_count: number | null;
          comment_count: number | null;
          share_count: number | null;
          recorded_at: string;
        }>;
      },
    ),
  );

  const sorted = videosWithStats.sort((a, b) => {
    switch (sortBy) {
      case "view_count":
        return (b.latest_view_count ?? 0) - (a.latest_view_count ?? 0);
      case "like_count":
        return (b.latest_like_count ?? 0) - (a.latest_like_count ?? 0);
      default:
        return (
          new Date(b.published_at ?? 0).getTime() -
          new Date(a.published_at ?? 0).getTime()
        );
    }
  });

  return sorted.slice(offset, offset + limit);
}

/**
 * TikTok動画の総数を取得する
 * @param startDate - 開始日（オプション）
 * @param endDate - 終了日（オプション）
 * @returns 総動画数
 */
export async function getTikTokVideoCount(
  startDate?: Date,
  endDate?: Date,
): Promise<number> {
  const supabase = await createAdminClient();

  let query = supabase
    .from("tiktok_videos")
    .select("*", { count: "exact", head: true })
    .eq("is_active", true);

  if (startDate) {
    query = query.gte("published_at", startDate.toISOString());
  }
  if (endDate) {
    const endOfDay = new Date(endDate);
    endOfDay.setDate(endOfDay.getDate() + 1);
    query = query.lt("published_at", endOfDay.toISOString());
  }

  const { count, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch TikTok video count: ${error.message}`);
  }

  return count || 0;
}

/**
 * TikTok動画のサマリー統計を取得する
 * @param startDate - 開始日（オプション）
 * @param endDate - 終了日（オプション）
 * @returns サマリー統計
 */
export async function getTikTokStatsSummary(
  startDate?: Date,
  endDate?: Date,
): Promise<StatsSummary> {
  const supabase = await createAdminClient();

  let query = supabase
    .from("tiktok_videos")
    .select(
      `
      id,
      published_at,
      tiktok_video_stats(
        view_count,
        like_count,
        comment_count,
        share_count,
        recorded_at
      )
    `,
    )
    .eq("is_active", true);

  if (startDate) {
    query = query.gte("published_at", startDate.toISOString());
  }
  if (endDate) {
    const endOfDay = new Date(endDate);
    endOfDay.setDate(endOfDay.getDate() + 1);
    query = query.lt("published_at", endOfDay.toISOString());
  }

  // 日次増加数の計算に必要なのは最新・前日・前々日のみ（統計は1動画につき1日1件）
  const { data: videos, error } = await query
    .order("recorded_at", {
      referencedTable: "tiktok_video_stats",
      ascending: false,
    })
    .limit(3, { referencedTable: "tiktok_video_stats" });

  if (error) {
    throw new Error(`Failed to fetch TikTok stats summary: ${error.message}`);
  }

  let totalLikes = 0;
  let totalComments = 0;
  let totalShares = 0;
  let recentVideosCount = 0;

  const { today, yesterday, dayBeforeYesterday } = getJstRecentDates();

  let hasTodayVideos = false;
  for (const video of videos || []) {
    const publishedAt = video.published_at as string | null;
    if (publishedAt && toJstDateString(new Date(publishedAt)) === today) {
      hasTodayVideos = true;
      break;
    }
  }

  // 各動画の統計データを収集
  const allVideoStats: VideoStatsRecord[][] = [];

  for (const video of videos || []) {
    const publishedAt = video.published_at as string | null;
    const publishedDateJst = publishedAt
      ? toJstDateString(new Date(publishedAt))
      : null;
    if (
      publishedDateJst === today ||
      (!hasTodayVideos && publishedDateJst === yesterday)
    ) {
      recentVideosCount++;
    }

    const stats = video.tiktok_video_stats as Array<{
      view_count: number | null;
      like_count: number | null;
      comment_count: number | null;
      share_count: number | null;
      recorded_at: string;
    }>;

    const sortedStats = [...stats].sort(
      (a, b) =>
        new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime(),
    );

    const latestStats = getLatestStats(stats);
    if (latestStats) {
      totalLikes += latestStats.like_count ?? 0;
      totalComments += latestStats.comment_count ?? 0;
      totalShares += latestStats.share_count ?? 0;
    }

    // 日次増加計算用にrecorded_atをJST日付文字列に変換
    const videoStatsRecords: VideoStatsRecord[] = sortedStats.map((s) => ({
      recorded_at: toJstDateString(new Date(s.recorded_at)),
      view_count: s.view_count,
    }));
    allVideoStats.push(videoStatsRecords);
  }

  // 日次増加数を計算
  const { totalViews, dailyViewsIncrease } = calculateDailyViewsIncrease(
    allVideoStats,
    today,
    yesterday,
    dayBeforeYesterday,
  );

  return {
    totalVideos: videos?.length ?? 0,
    totalViews,
    totalLikes,
    totalComments,
    totalShares,
    dailyViewsIncrease,
    dailyVideosIncrease: recentVideosCount,
  };
}

/**
 * 全体の日別統計推移を取得する（期間内に公開された動画のみ）
 * @param startDate - 開始日（オプション）
 * @param endDate - 終了日（オプション）
 * @returns 日別の合計統計
 */
export async function getOverallStatsHistory(
  startDate?: Date,
  endDate?: Date,
): Promise<OverallStatsHistoryItem[]> {
  const supabase = await createAdminClient();

  // 終了日は翌日の0時までを含める
  let endBefore: Date | undefined;
  if (endDate) {
    endBefore = new Date(endDate);
    endBefore.setDate(endBefore.getDate() + 1);
  }

  const { data, error } = await supabase.rpc("get_tiktok_daily_stats", {
    start_date: startDate?.toISOString(),
    end_before: endBefore?.toISOString(),
  });

  if (error) {
    throw new Error(`Failed to fetch overall stats history: ${error.message}`);
  }

  // 本日以降のデータを除外
  const { filterBeforeToday } = await import("@/lib/utils/date-utils");
  return filterBeforeToday(data ?? []);
}

/**
 * 日別の動画投稿数を取得する
 * @param startDate - 開始日（オプション、デフォルトは2026年1月1日）
 * @param endDate - 終了日（オプション、デフォルトは今日）
 * @returns 日別の動画投稿数
 */
export async function getVideoCountByDate(
  startDate?: Date,
  endDate?: Date,
): Promise<VideoCountByDateItem[]> {
  const supabase = await createAdminClient();

  const effectiveStartDate = startDate || new Date("2026-01-01");
  const effectiveEndDate = endDate || new Date();

  let query = supabase
    .from("tiktok_videos")
    .select("published_at")
    .eq("is_active", true)
    .order("published_at", { ascending: true });

  query = query.gte("published_at", effectiveStartDate.toISOString());
  const endOfDay = new Date(effectiveEndDate);
  endOfDay.setDate(endOfDay.getDate() + 1);
  query = query.lt("published_at", endOfDay.toISOString());

  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch video count by date: ${error.message}`);
  }

  const dailyCount = countVideosByDate(
    (data || []).map((video) => video.published_at),
  );

  const result = generateDateRange(
    effectiveStartDate,
    effectiveEndDate,
    dailyCount,
  );

  // 本日以降のデータを除外
  const { filterBeforeToday } = await import("@/lib/utils/date-utils");
  return filterBeforeToday(result);
}
