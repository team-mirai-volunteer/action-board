-- ミッション別ランキング（get_period_mission_ranking / get_user_period_mission_ranking）用
-- 既存の索引は user_id が先頭のため、mission_id での絞り込みに使えなかった。
-- 書き込みロックを避けたい場合は、適用前に同名の索引を CREATE INDEX CONCURRENTLY で
-- 手動作成しておけば、このマイグレーションは何もしない。
CREATE INDEX IF NOT EXISTS idx_achievements_mission_season
  ON public.achievements (mission_id, season_id);
