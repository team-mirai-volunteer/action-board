import { hashReferralEmail } from "./referral";

jest.mock("@/lib/supabase/adminClient", () => ({
  createAdminClient: jest.fn(),
}));
jest.mock("@/lib/supabase/client", () => ({
  createClient: jest.fn(),
}));

describe("hashReferralEmail", () => {
  it("SHA-256の16進64文字を返し、メールアドレスそのものを含まない", () => {
    const hash = hashReferralEmail("invitee@example.com");

    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain("invitee");
  });

  it("マイグレーションのSQL（lower → sha256 → hex）と同じ値になる", () => {
    // echo -n 'invitee@example.com' | sha256sum
    expect(hashReferralEmail("invitee@example.com")).toBe(
      "edae53d24792c2c262a47c0ed8a17301d237cb77ffcf424d6dc8ba64e50dfdc4",
    );
  });

  it("大文字小文字の違いは同じメールアドレスとして扱う", () => {
    expect(hashReferralEmail("Invitee@Example.COM")).toBe(
      hashReferralEmail("invitee@example.com"),
    );
  });

  it("別のメールアドレスは別の値になる", () => {
    expect(hashReferralEmail("a@example.com")).not.toBe(
      hashReferralEmail("b@example.com"),
    );
  });
});
