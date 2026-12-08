import { getMissionDisplayCount } from "@/features/missions/utils/get-mission-display-count";
import type { Tables } from "@/lib/types/supabase";
import { cn } from "@/lib/utils/utils";
import { HorizontalScrollContainer } from "./horizontal-scroll-container";
import Mission from "./mission-card";

type MissionCardScrollListProps = {
  missions: Tables<"missions">[];
  achievementCountMap: Map<string, number>;
  postingCountMap: Map<string, number>;
  userAchievementCountMap: Map<string, number>;
  /**
   * PC（lg 以上）での並べ方
   * - "scroll": 横スクロール1列（既定。はじめのミッション・注目ミッションなど短いリスト向け）
   * - "grid": 1行4枚のグリッドで折り返す（カテゴリ別一覧など件数が多いリスト向け）
   */
  pcLayout?: "scroll" | "grid";
};

// ミッションカードを並べる共通部品。
// スマホ・タブレット（lg 未満）では幅300pxのカードを横スクロールで並べる。
// PC（lg 以上）はカード幅を「1行4枚」に揃えたうえで、pcLayout で並べ方を切り替える
// （既定は横スクロール、"grid" で折り返し）。
// トップページの各ミッションセクションで同じカードサイズ・並び方にするために使う
export function MissionCardScrollList({
  missions,
  achievementCountMap,
  postingCountMap,
  userAchievementCountMap,
  pcLayout = "scroll",
}: MissionCardScrollListProps) {
  const isGrid = pcLayout === "grid";
  return (
    <HorizontalScrollContainer>
      <div
        className={cn(
          "flex w-fit gap-4 pl-4 md:pl-0 pr-4 pb-2 pt-4",
          // PC ではどちらの並べ方でもカード幅を「1行4枚」に揃える
          "lg:grid lg:w-full lg:pr-10",
          isGrid
            ? "lg:grid-cols-4"
            : "lg:grid-flow-col lg:auto-cols-[calc((100%-3rem)/4)]",
        )}
      >
        {missions.map((mission) => (
          <div key={mission.id} className="shrink-0 w-[300px] lg:w-auto">
            <Mission
              mission={mission}
              achievementsCount={getMissionDisplayCount(
                mission.id,
                achievementCountMap,
                postingCountMap,
              )}
              userAchievementCount={
                userAchievementCountMap.get(mission.id) ?? 0
              }
            />
          </div>
        ))}
      </div>
    </HorizontalScrollContainer>
  );
}
