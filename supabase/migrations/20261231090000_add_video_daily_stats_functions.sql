-- 動画統計の日別合計をDB側で集計する関数を追加
-- これまでは統計の生データ（動画数 × 日数）を全行アプリへ返して集計しており、
-- ソートの一時ファイル書き込みがDisk IOを圧迫していた。
-- また、API の max_rows を超えると新しい日付のデータが欠けていた。

-- YouTube: end_before は排他的（published_at < end_before）
CREATE OR REPLACE FUNCTION public.get_youtube_daily_stats(
  start_date TIMESTAMPTZ DEFAULT NULL,
  end_before TIMESTAMPTZ DEFAULT NULL
)
RETURNS TABLE (
  date DATE,
  total_views BIGINT,
  total_likes BIGINT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT
    s.recorded_at,
    COALESCE(SUM(s.view_count), 0)::BIGINT,
    COALESCE(SUM(s.like_count), 0)::BIGINT
  FROM public.youtube_video_stats s
  INNER JOIN public.youtube_videos v ON v.video_id = s.video_id
  WHERE v.is_active
    AND (start_date IS NULL OR v.published_at >= start_date)
    AND (end_before IS NULL OR v.published_at < end_before)
  GROUP BY s.recorded_at
  ORDER BY s.recorded_at;
$$;

-- TikTok: end_before は排他的（published_at < end_before）
CREATE OR REPLACE FUNCTION public.get_tiktok_daily_stats(
  start_date TIMESTAMPTZ DEFAULT NULL,
  end_before TIMESTAMPTZ DEFAULT NULL
)
RETURNS TABLE (
  date DATE,
  total_views BIGINT,
  total_likes BIGINT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT
    s.recorded_at,
    COALESCE(SUM(s.view_count), 0)::BIGINT,
    COALESCE(SUM(s.like_count), 0)::BIGINT
  FROM public.tiktok_video_stats s
  INNER JOIN public.tiktok_videos v ON v.id = s.tiktok_video_id
  WHERE v.is_active
    AND (start_date IS NULL OR v.published_at >= start_date)
    AND (end_before IS NULL OR v.published_at < end_before)
  GROUP BY s.recorded_at
  ORDER BY s.recorded_at;
$$;

-- 重い集計をAPI経由で直接呼ばれないよう、サーバー（service_role）のみに限定する
REVOKE ALL ON FUNCTION public.get_youtube_daily_stats(TIMESTAMPTZ, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_youtube_daily_stats(TIMESTAMPTZ, TIMESTAMPTZ) TO service_role;
REVOKE ALL ON FUNCTION public.get_tiktok_daily_stats(TIMESTAMPTZ, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_tiktok_daily_stats(TIMESTAMPTZ, TIMESTAMPTZ) TO service_role;
