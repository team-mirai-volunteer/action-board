-- メインリンクのボタン下に表示する補足メモ（例: 録画の視聴パスワード）
-- note_value はコピーボタンでクリップボードにコピーできる
ALTER TABLE mission_main_links ADD COLUMN IF NOT EXISTS note_label TEXT;
ALTER TABLE mission_main_links ADD COLUMN IF NOT EXISTS note_value TEXT;

COMMENT ON COLUMN mission_main_links.note_label IS 'ボタン下に表示する補足メモの見出し（例: 視聴パスワード）';
COMMENT ON COLUMN mission_main_links.note_value IS 'ボタン下に表示する補足メモの値（コピー可能）';
