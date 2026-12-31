import { adminClient, getAnonClient } from "../utils";

// 他のデータと混ざらないよう、テスト専用の公開日を使う
const START = "2001-01-01T00:00:00.000Z";
const END_BEFORE = "2001-01-03T00:00:00.000Z";

const videos = [
  { published_at: "2001-01-01T00:00:00Z", is_active: true, views: [10, 20] },
  { published_at: "2001-01-02T23:59:59Z", is_active: true, views: [1, null] },
  // 以下は集計対象外（期間外・非公開）
  { published_at: "2001-01-03T00:00:00Z", is_active: true, views: [500, 500] },
  { published_at: "2001-01-01T12:00:00Z", is_active: false, views: [900, 900] },
];
const dates = ["2001-02-01", "2001-02-02"];
const expected = [
  { date: "2001-02-01", total_views: 11, total_likes: 2 },
  { date: "2001-02-02", total_views: 20, total_likes: 2 },
];

describe("動画統計の日別集計関数のテスト", () => {
  const videoIds = videos.map(() => crypto.randomUUID());

  beforeAll(async () => {
    const youtubeVideos = await adminClient.from("youtube_videos").insert(
      videos.map((v, i) => ({
        video_id: videoIds[i],
        video_url: `https://www.youtube.com/watch?v=${videoIds[i]}`,
        title: "テスト動画",
        channel_id: "test-channel",
        published_at: v.published_at,
        is_active: v.is_active,
      })),
    );
    expect(youtubeVideos.error).toBeNull();
    const youtubeStats = await adminClient.from("youtube_video_stats").insert(
      videos.flatMap((v, i) =>
        dates.map((recorded_at, d) => ({
          video_id: videoIds[i],
          recorded_at,
          view_count: v.views[d],
          like_count: 1,
        })),
      ),
    );
    expect(youtubeStats.error).toBeNull();

    const tiktokVideos = await adminClient.from("tiktok_videos").insert(
      videos.map((v, i) => ({
        id: videoIds[i],
        video_id: videoIds[i],
        creator_id: "test-creator",
        video_url: `https://www.tiktok.com/@test/video/${videoIds[i]}`,
        published_at: v.published_at,
        is_active: v.is_active,
      })),
    );
    expect(tiktokVideos.error).toBeNull();
    const tiktokStats = await adminClient.from("tiktok_video_stats").insert(
      videos.flatMap((v, i) =>
        dates.map((recorded_at, d) => ({
          tiktok_video_id: videoIds[i],
          recorded_at,
          view_count: v.views[d],
          like_count: 1,
        })),
      ),
    );
    expect(tiktokStats.error).toBeNull();
  });

  afterAll(async () => {
    // 統計は ON DELETE CASCADE で削除される
    await adminClient.from("youtube_videos").delete().in("video_id", videoIds);
    await adminClient.from("tiktok_videos").delete().in("id", videoIds);
  });

  test.each([
    "get_youtube_daily_stats",
    "get_tiktok_daily_stats",
  ] as const)("%s は対象期間の公開動画だけを日別に合計する", async (fn) => {
    const { data, error } = await adminClient.rpc(fn, {
      start_date: START,
      end_before: END_BEFORE,
    });
    expect(error).toBeNull();
    expect(data).toEqual(expected);
  });

  test.each([
    "get_youtube_daily_stats",
    "get_tiktok_daily_stats",
  ] as const)("%s は匿名ユーザーからは実行できない", async (fn) => {
    const { error } = await getAnonClient().rpc(fn);
    expect(error).not.toBeNull();
  });
});
