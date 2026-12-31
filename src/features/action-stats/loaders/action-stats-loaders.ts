"use server";

import {
  ACTION_STATS_REVALIDATE_SECONDS,
  withStatsCache,
} from "@/lib/utils/stats-cache";
import {
  getActionStatsSummary as getActionStatsSummaryService,
  getDailyActionHistory as getDailyActionHistoryService,
  getDailyActiveUsersHistory as getDailyActiveUsersHistoryService,
  getMissionActionRanking as getMissionActionRankingService,
} from "../services/action-stats-service";

const revalidate = ACTION_STATS_REVALIDATE_SECONDS;

const getCachedActionStatsSummary = withStatsCache(
  getActionStatsSummaryService,
  {
    key: "action-stats-summary",
    revalidate,
    fallback: { totalActions: 0, activeUsers: 0 },
  },
);

const getCachedDailyActionHistory = withStatsCache(
  getDailyActionHistoryService,
  {
    key: "action-stats-daily-actions",
    revalidate,
    fallback: [],
  },
);

const getCachedDailyActiveUsersHistory = withStatsCache(
  getDailyActiveUsersHistoryService,
  {
    key: "action-stats-daily-active-users",
    revalidate,
    fallback: [],
  },
);

const getCachedMissionActionRanking = withStatsCache(
  getMissionActionRankingService,
  {
    key: "action-stats-mission-ranking",
    revalidate,
    fallback: [],
  },
);

export async function getActionStatsSummary(startDate?: Date, endDate?: Date) {
  return getCachedActionStatsSummary(startDate, endDate);
}

export async function getDailyActionHistory(startDate?: Date, endDate?: Date) {
  return getCachedDailyActionHistory(startDate, endDate);
}

export async function getDailyActiveUsersHistory(
  startDate?: Date,
  endDate?: Date,
) {
  return getCachedDailyActiveUsersHistory(startDate, endDate);
}

export async function getMissionActionRanking(
  startDate?: Date,
  endDate?: Date,
  limit?: number,
) {
  return getCachedMissionActionRanking(startDate, endDate, limit);
}
