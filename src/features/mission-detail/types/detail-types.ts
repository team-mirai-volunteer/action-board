import type { User } from "@supabase/supabase-js";
import type { CategoryWithMissions } from "@/features/missions/utils/group-missions-by-category";
import type { Tables } from "@/lib/types/supabase";

export type MissionArtifact = Tables<"mission_artifacts">;

export type Achievement = {
  created_at: string;
  id: string;
  mission_id: string | null;
  user_id: string | null;
};

export type SubmissionData = {
  id: string; // achievement_id
  mission_id: string;
  user_id: string;
  season_id: string;
  artifacts: MissionArtifact[];
  created_at: string;
};

export type MissionPageData = {
  mission: Tables<"missions">;
  userAchievements: Achievement[];
  submissions: SubmissionData[];
  userAchievementCount: number;
  userAchievementCountMap: Map<string, number>;
  totalAchievementCount: number;
  referralCode: string | null;
  /** 先頭のメインリンク（LINK_ACCESS ミッションの達成用） */
  mainLink: Tables<"mission_main_links"> | null;
  /** メインリンク一覧（sort_no 昇順）。ログイン時のみボタンとして表示する */
  mainLinks: Tables<"mission_main_links">[];
  allCategoryMissions: CategoryWithMissions[];
};

export type ButtonLabelProps = {
  authUser: User | null;
  achievement: Achievement | null;
  userAchievementCount: number;
  maxAchievementCount: number | null;
};
