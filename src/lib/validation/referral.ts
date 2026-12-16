import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/adminClient";
import { createClient } from "@/lib/supabase/client";

/**
 * REFERRAL成果物の text_content に入れる固定値。
 * 被紹介者を特定できる情報は成果物に保存しない（紹介者本人が読めるテーブルのため）。
 */
export const REFERRAL_ARTIFACT_TEXT = "referral";

export async function isValidReferralCode(code: string): Promise<boolean> {
  const supabase = createClient();
  const { data } = await supabase
    .from("user_referral")
    .select("user_id")
    .eq("referral_code", code)
    .eq("del_flg", false)
    .maybeSingle();
  return !!data;
}

/**
 * 紹介の重複確認に使うメールアドレスのハッシュ（小文字化 → SHA-256 の16進）。
 * 既存データを移したマイグレーションと同じ計算にしておく。
 */
export function hashReferralEmail(email: string): string {
  return createHash("sha256").update(email.toLowerCase(), "utf8").digest("hex");
}

/**
 * 紹介経由で登録したメールアドレスを、重複確認用にハッシュで記録する。
 * 同じメールアドレスが記録済みなら false を返す（紹介の重複）。
 * 確認と記録を1回の INSERT で行うので、同時に登録されても二重には数えない。
 */
export async function claimReferralEmail(email: string): Promise<boolean> {
  const supabase = await createAdminClient();
  const { error } = await supabase
    .from("referral_email_hashes")
    .insert({ email_hash: hashReferralEmail(email) });

  if (!error) return true;
  // 一意制約違反 = 記録済み
  if (error.code === "23505") return false;

  throw new Error(`紹介の記録に失敗しました: ${error.message}`);
}
