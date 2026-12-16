import {
  adminClient,
  cleanupTestUser,
  createTestUser,
  getAnonClient,
} from "../utils";

describe("referral_email_hashes テーブルのRLSテスト", () => {
  let user: Awaited<ReturnType<typeof createTestUser>>;
  const emailHash = `test-${crypto.randomUUID()}`;

  beforeEach(async () => {
    user = await createTestUser(`${crypto.randomUUID()}@example.com`);
    const { error } = await adminClient
      .from("referral_email_hashes")
      .insert({ email_hash: emailHash });
    expect(error).toBeNull();
  });

  afterEach(async () => {
    await adminClient
      .from("referral_email_hashes")
      .delete()
      .eq("email_hash", emailHash);
    await cleanupTestUser(user.user.userId);
  });

  test("匿名ユーザーは読めない", async () => {
    const { data } = await getAnonClient()
      .from("referral_email_hashes")
      .select("*");

    expect(data ?? []).toHaveLength(0);
  });

  test("認証済みユーザーは読めない", async () => {
    const { data } = await user.client
      .from("referral_email_hashes")
      .select("*");

    expect(data ?? []).toHaveLength(0);
  });

  test("認証済みユーザーは書き込めない", async () => {
    const { error } = await user.client
      .from("referral_email_hashes")
      .insert({ email_hash: `test-${crypto.randomUUID()}` });

    expect(error).toBeTruthy();
  });

  test("service_role は読める", async () => {
    const { data, error } = await adminClient
      .from("referral_email_hashes")
      .select("email_hash")
      .eq("email_hash", emailHash);

    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });
});

describe("mission_artifacts の REFERRAL 成果物", () => {
  test("固定値以外の text_content は保存できない", async () => {
    const referrer = await createTestUser(`${crypto.randomUUID()}@example.com`);
    try {
      const { data: mission } = await adminClient
        .from("missions")
        .select("id")
        .eq("required_artifact_type", "REFERRAL")
        .limit(1)
        .single();
      const { data: achievement } = await adminClient
        .from("achievements")
        .insert({ user_id: referrer.user.userId, mission_id: mission?.id })
        .select("id")
        .single();
      if (!achievement) throw new Error("achievement の作成に失敗しました");

      const { error: rejected } = await adminClient
        .from("mission_artifacts")
        .insert({
          user_id: referrer.user.userId,
          achievement_id: achievement.id,
          artifact_type: "REFERRAL",
          text_content: "invitee@example.com",
        });
      expect(rejected?.code).toBe("23514");

      const { error: accepted } = await adminClient
        .from("mission_artifacts")
        .insert({
          user_id: referrer.user.userId,
          achievement_id: achievement.id,
          artifact_type: "REFERRAL",
          text_content: "referral",
        });
      expect(accepted).toBeNull();
    } finally {
      await cleanupTestUser(referrer.user.userId);
    }
  });
});
