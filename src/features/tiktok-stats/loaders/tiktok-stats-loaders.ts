"use server";

import {
  VIDEO_STATS_REVALIDATE_SECONDS,
  withStatsCache,
} from "@/lib/utils/stats-cache";
import {
  getOverallStatsHistory as getOverallStatsHistoryService,
  getTikTokStatsSummary as getTikTokStatsSummaryService,
  getTikTokVideoCount as getTikTokVideoCountService,
  getTikTokVideosWithStats as getTikTokVideosWithStatsService,
  getVideoCountByDate as getVideoCountByDateService,
} from "../services/tiktok-stats-service";
import type { SortType } from "../types";

const revalidate = VIDEO_STATS_REVALIDATE_SECONDS;

const getCachedVideos = withStatsCache(getTikTokVideosWithStatsService, {
  key: "tiktok-stats-videos",
  revalidate,
  fallback: [],
});

const getCachedVideoCount = withStatsCache(getTikTokVideoCountService, {
  key: "tiktok-stats-video-count",
  revalidate,
  fallback: 0,
});

const getCachedSummary = withStatsCache(getTikTokStatsSummaryService, {
  key: "tiktok-stats-summary",
  revalidate,
  fallback: {
    totalVideos: 0,
    totalViews: 0,
    totalLikes: 0,
    totalComments: 0,
    totalShares: 0,
  },
});

const getCachedOverallHistory = withStatsCache(getOverallStatsHistoryService, {
  key: "tiktok-stats-overall-history",
  revalidate,
  fallback: [],
});

const getCachedVideoCountByDate = withStatsCache(getVideoCountByDateService, {
  key: "tiktok-stats-video-count-by-date",
  revalidate,
  fallback: [],
});

export async function getTikTokVideosWithStats(
  limit: number,
  offset: number,
  sortBy: SortType,
  startDate?: Date,
  endDate?: Date,
) {
  return getCachedVideos(limit, offset, sortBy, startDate, endDate);
}

export async function getTikTokVideoCount(startDate?: Date, endDate?: Date) {
  return getCachedVideoCount(startDate, endDate);
}

export async function getTikTokStatsSummary(startDate?: Date, endDate?: Date) {
  return getCachedSummary(startDate, endDate);
}

export async function getOverallStatsHistory(startDate?: Date, endDate?: Date) {
  return getCachedOverallHistory(startDate, endDate);
}

export async function getVideoCountByDate(startDate?: Date, endDate?: Date) {
  return getCachedVideoCountByDate(startDate, endDate);
}
