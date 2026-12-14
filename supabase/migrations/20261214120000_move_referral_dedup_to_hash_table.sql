-- 紹介ミッション(REFERRAL)の重複確認を、成果物テーブルから専用テーブルへ移す。
--
-- これまでは被紹介者のメールアドレスを mission_artifacts.text_content に平文で保存し、
-- 重複確認に使っていた。mission_artifacts は紹介者本人が RLS で読めるテーブルで、
-- ミッション詳細ページの達成履歴にも載るため、紹介者に被紹介者のメールアドレスが渡っていた。
--
-- 対応:
--   1. 重複確認用に、メールアドレスの SHA-256 ハッシュだけを持つテーブルを作る
--      （RLS 有効・ポリシーなし = service_role からのみ読み書きできる）
--   2. 既存の REFERRAL 成果物のメールアドレスをハッシュ化して移す
--   3. 既存の REFERRAL 成果物の text_content を固定値に置き換える
--   4. REFERRAL 成果物に固定値以外を保存できないよう制約を付ける

-- 1. 重複確認用テーブル
CREATE TABLE public.referral_email_hashes (
  email_hash text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.referral_email_hashes IS '紹介経由で登録済みのメールアドレスのSHA-256ハッシュ。同じメールアドレスでの紹介の重複カウントを防ぐ';
COMMENT ON COLUMN public.referral_email_hashes.email_hash IS '小文字化したメールアドレスのSHA-256(16進)';

ALTER TABLE public.referral_email_hashes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.referral_email_hashes FROM anon, authenticated;

-- 2. 既存データをハッシュ化して移す
INSERT INTO public.referral_email_hashes (email_hash, created_at)
SELECT
  encode(sha256(convert_to(lower(text_content), 'UTF8')), 'hex'),
  min(created_at)
FROM public.mission_artifacts
WHERE artifact_type = 'REFERRAL'
  AND text_content <> 'referral'
GROUP BY 1
ON CONFLICT (email_hash) DO NOTHING;

-- 3. 成果物側のメールアドレスを消す
UPDATE public.mission_artifacts
SET text_content = 'referral'
WHERE artifact_type = 'REFERRAL'
  AND text_content <> 'referral';

-- 4. 以後、REFERRAL 成果物には固定値しか保存できない
ALTER TABLE public.mission_artifacts
ADD CONSTRAINT referral_artifact_has_no_personal_data CHECK (
  artifact_type <> 'REFERRAL' OR text_content = 'referral'
);
