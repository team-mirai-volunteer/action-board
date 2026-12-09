import { CheckIcon, CircleDashed } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface MissionAchievementStatusProps {
  hasReachedMaxAchievements: boolean;
  userAchievementCount: number;
  maxAchievementCount: number | null;
}

export default function MissionAchievementStatus({
  hasReachedMaxAchievements,
  userAchievementCount,
  maxAchievementCount,
}: MissionAchievementStatusProps) {
  if (hasReachedMaxAchievements) {
    return (
      <Badge variant="outline" className="text-xxs px-2 bg-neutral-950 -mt-3">
        <CheckIcon size={14} className="mr-1 text-white" />
        <span className="text-white">達成済み</span>
      </Badge>
    );
  }

  if (maxAchievementCount !== null) {
    const isPartiallyComplete = userAchievementCount > 0;

    return (
      <Badge
        variant="outline"
        className="text-xxs px-2 bg-white -mt-3 whitespace-nowrap"
      >
        {isPartiallyComplete ? (
          <CheckIcon size={14} className="mr-1" />
        ) : (
          <CircleDashed size={14} className="mr-1" />
        )}
        {userAchievementCount}回達成（上限{maxAchievementCount}回）
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="text-xxs px-2 bg-white -mt-3">
      <span>
        {userAchievementCount > 0 ? (
          <CheckIcon size={14} className="mr-1" />
        ) : (
          <CircleDashed size={14} className="mr-1" />
        )}
      </span>
      {userAchievementCount}回達成
    </Badge>
  );
}
