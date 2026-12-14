import { createClient } from "@/lib/supabase/client";
import { getMyProfile } from "./profile";

jest.unmock("./profile");

test("プロフィール設定では本人の生年月日だけを非公開情報から取得する", async () => {
  const user = { id: "current-user" };
  const data = { date_of_birth: "1990-01-01" };
  const query = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data, error: null }),
  };
  const from = jest.fn().mockReturnValue(query);
  jest.mocked(createClient).mockReturnValue({
    auth: { getUser: jest.fn().mockResolvedValue({ data: { user } }) },
    from,
  } as unknown as ReturnType<typeof createClient>);

  await expect(getMyProfile()).resolves.toEqual(data);
  expect(from).toHaveBeenCalledWith("private_users");
  expect(query.select).toHaveBeenCalledWith("date_of_birth");
  expect(query.eq).toHaveBeenCalledWith("id", user.id);
});
