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

export async function isEmailAlreadyUsedInReferral(
  email: string,
): Promise<boolean> {
  const supabase = await createAdminClient();
  const { data, error } = await supabase
    .from("referral_email_hashes")
    .select("email_hash")
    .eq("email_hash", hashReferralEmail(email))
    .maybeSingle();

  if (error) {
    // 確認できないときは重複扱いにせず、呼び出し側で紹介の記録ごと取りやめる
    throw new Error(`紹介の重複確認に失敗しました: ${error.message}`);
  }

  return !!data;
}

/**
 * 紹介経由で登録したメールアドレスを、重複確認用にハッシュで記録する。
 */
export async function recordReferralEmail(email: string): Promise<void> {
  const supabase = await createAdminClient();
  const { error } = await supabase
    .from("referral_email_hashes")
    .upsert(
      { email_hash: hashReferralEmail(email) },
      { onConflict: "email_hash", ignoreDuplicates: true },
    );

  if (error) {
    throw new Error(`紹介の記録に失敗しました: ${error.message}`);
  }
}
