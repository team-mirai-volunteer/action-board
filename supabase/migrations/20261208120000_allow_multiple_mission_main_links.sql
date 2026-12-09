-- ミッションのメインリンクを1ミッションにつき複数持てるようにする
-- （本文内のリンクを、ログイン時のみ表示されるボタンに移すため）
ALTER TABLE mission_main_links DROP CONSTRAINT IF EXISTS unique_mission_main_link;

ALTER TABLE mission_main_links ADD COLUMN IF NOT EXISTS sort_no INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_mission_main_links_mission_id_sort_no
  ON mission_main_links (mission_id, sort_no);

COMMENT ON TABLE mission_main_links IS 'ミッションのメインリンク情報（1ミッションにつき複数可。sort_no 順に表示）';
COMMENT ON COLUMN mission_main_links.sort_no IS '表示順（昇順）';
