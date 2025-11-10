import { getAllAnalytics, getClicksForJob, getJobAnalytics, recordClick } from '../services/analyticsService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const recordClickHandler = asyncHandler(async (req, res) => {
  const clickEvent = await recordClick(req.body);

  res.status(201).json({
    success: true,
    message: 'Click recorded successfully',
    data: {
      id: clickEvent.id,
      jobId: clickEvent.jobId,
      jobName: clickEvent.jobName,
      timestamp: clickEvent.createdAt,
    },
  });
});

export const getJobAnalyticsHandler = asyncHandler(async (req, res) => {
  const { analytics, recentClicks } = await getJobAnalytics(req.params.jobId);

  res.json({
    success: true,
    data: {
      jobId: analytics.jobId,
      totalClicks: analytics.totalClicks,
      uniqueUsers: analytics.uniqueUsers,
      lastClickAt: analytics.lastClickAt,
      recentClicks: recentClicks.map((click) => ({
        id: click.id,
        jobName: click.jobName,
        timestamp: click.createdAt,
      })),
    },
  });
});

export const getAllAnalyticsHandler = asyncHandler(async (req, res) => {
  const analytics = await getAllAnalytics(req.query);

  res.json({
    success: true,
    data: analytics,
    count: analytics.length,
  });
});

export const getClicksForJobHandler = asyncHandler(async (req, res) => {
  const { clicks, pagination } = await getClicksForJob(req.params.jobId, req.query);

  res.json({
    success: true,
    data: clicks,
    pagination,
  });
});
