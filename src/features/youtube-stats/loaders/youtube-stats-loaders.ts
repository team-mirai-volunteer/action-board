"use server";

import {
  VIDEO_STATS_REVALIDATE_SECONDS,
  withStatsCache,
} from "@/lib/utils/stats-cache";
import {
  getOverallStatsHistory as getOverallStatsHistoryService,
  getVideoCountByDate as getVideoCountByDateService,
  getYouTubeStatsSummary as getYouTubeStatsSummaryService,
  getYouTubeVideoCount as getYouTubeVideoCountService,
  getYouTubeVideosWithStats as getYouTubeVideosWithStatsService,
} from "../services/youtube-stats-service";
import type { SortType } from "../types";

const revalidate = VIDEO_STATS_REVALIDATE_SECONDS;

const getCachedVideos = withStatsCache(getYouTubeVideosWithStatsService, {
  key: "youtube-stats-videos",
  revalidate,
  fallback: [],
});

const getCachedVideoCount = withStatsCache(getYouTubeVideoCountService, {
  key: "youtube-stats-video-count",
  revalidate,
  fallback: 0,
});

const getCachedSummary = withStatsCache(getYouTubeStatsSummaryService, {
  key: "youtube-stats-summary",
  revalidate,
  fallback: {
    totalVideos: 0,
    totalViews: 0,
    totalLikes: 0,
    totalComments: 0,
  },
});

const getCachedOverallHistory = withStatsCache(getOverallStatsHistoryService, {
  key: "youtube-stats-overall-history",
  revalidate,
  fallback: [],
});

const getCachedVideoCountByDate = withStatsCache(getVideoCountByDateService, {
  key: "youtube-stats-video-count-by-date",
  revalidate,
  fallback: [],
});

export async function getYouTubeVideosWithStats(
  limit: number,
  offset: number,
  sortBy: SortType,
  startDate?: Date,
  endDate?: Date,
) {
  return getCachedVideos(limit, offset, sortBy, startDate, endDate);
}

export async function getYouTubeVideoCount(startDate?: Date, endDate?: Date) {
  return getCachedVideoCount(startDate, endDate);
}

export async function getYouTubeStatsSummary(startDate?: Date, endDate?: Date) {
  return getCachedSummary(startDate, endDate);
}

export async function getOverallStatsHistory(startDate?: Date, endDate?: Date) {
  return getCachedOverallHistory(startDate, endDate);
}

export async function getVideoCountByDate(startDate?: Date, endDate?: Date) {
  return getCachedVideoCountByDate(startDate, endDate);
}
