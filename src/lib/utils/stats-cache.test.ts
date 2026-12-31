import { unstable_cache } from "next/cache";
import { floorToHour, withStatsCache } from "./stats-cache";

jest.mock("next/cache", () => ({
  unstable_cache: jest.fn((fn) => fn),
}));

describe("floorToHour", () => {
  test("分以下を切り捨てる", () => {
    expect(floorToHour(new Date("2026-05-01T12:34:56.789Z"))).toEqual(
      new Date("2026-05-01T12:00:00.000Z"),
    );
  });

  test("0時ちょうどの日時は変わらない", () => {
    const date = new Date("2026-01-01T00:00:00.000Z");
    expect(floorToHour(date)).toEqual(date);
  });
});

describe("withStatsCache", () => {
  test("キーと有効期間を指定してキャッシュする", () => {
    const fetcher = jest.fn();
    withStatsCache(fetcher, { key: "test", revalidate: 60, fallback: null });
    expect(unstable_cache).toHaveBeenCalledWith(fetcher, ["test"], {
      revalidate: 60,
    });
  });

  test("Date引数だけを1時間単位に丸めて渡す", async () => {
    const fetcher = jest.fn(
      async (_limit: number, _start?: Date, _end?: Date) => "ok",
    );
    const cached = withStatsCache(fetcher, {
      key: "test",
      revalidate: 60,
      fallback: "fallback",
    });

    await expect(
      cached(40, new Date("2026-05-01T12:34:56Z"), undefined),
    ).resolves.toBe("ok");
    expect(fetcher).toHaveBeenCalledWith(
      40,
      new Date("2026-05-01T12:00:00Z"),
      undefined,
    );
  });

  test("取得に失敗したらfallbackを返す", async () => {
    const errorSpy = jest.spyOn(console, "error").mockImplementation();
    const cached = withStatsCache(
      async (): Promise<string[]> => {
        throw new Error("timeout");
      },
      { key: "test", revalidate: 60, fallback: [] },
    );

    await expect(cached()).resolves.toEqual([]);
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});
