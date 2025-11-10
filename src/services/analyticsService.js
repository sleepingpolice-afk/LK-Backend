import { findAnalyticsByJobId, findAllAnalytics, upsertJobAnalytics } from '../repositories/analyticsRepository.js';
import { createClickEvent, findRecentClicks, findClicksByJob, countClicksByJob } from '../repositories/clickRepository.js';
import { HttpError } from '../utils/httpError.js';

const THIRTY_DAYS_IN_MS = 30 * 24 * 60 * 60 * 1000;

const sanitizeNumber = (value, { defaultValue, min, max }) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return defaultValue;
  const boundedMin = typeof min === 'number' ? Math.max(parsed, min) : parsed;
  const bounded = typeof max === 'number' ? Math.min(boundedMin, max) : boundedMin;
  return bounded;
};

export const recordClick = async ({ jobId, jobName }) => {
  if (!jobId) {
    throw new HttpError(400, 'jobId is required');
  }

  const jobIdInt = Number(jobId);
  if (!Number.isInteger(jobIdInt)) {
    throw new HttpError(400, 'jobId must be a valid integer');
  }

  const jobIdString = String(jobIdInt);

  const click = await createClickEvent({
    jobId: jobIdString,
    jobName: jobName || 'Unknown Job',
  });

  await upsertJobAnalytics(jobIdInt, {
    createData: {
      totalClicks: 1,
      uniqueUsers: 1,
      lastClickAt: new Date(),
    },
    updateData: {
      totalClicks: { increment: 1 },
      uniqueUsers: { increment: 1 },
      lastClickAt: new Date(),
    },
  });

  return click;
};

export const getJobAnalytics = async (jobId) => {
  const jobIdInt = Number(jobId);
  if (!Number.isInteger(jobIdInt)) {
    throw new HttpError(400, 'jobId must be a valid integer');
  }

  const analytics = await findAnalyticsByJobId(jobIdInt);

  if (!analytics) {
    throw new HttpError(404, 'Analytics not found for this job');
  }

  const thirtyDaysAgo = new Date(Date.now() - THIRTY_DAYS_IN_MS);

  const recentClicks = await findRecentClicks(String(jobIdInt), {
    gte: thirtyDaysAgo,
    take: 100,
  });

  return {
    analytics,
    recentClicks,
  };
};

const allowedAnalyticsSortFields = new Set([
  'totalClicks',
  'uniqueUsers',
  'lastClickAt',
  'createdAt',
]);

export const getAllAnalytics = async ({ limit, sortBy }) => {
  const take = sanitizeNumber(limit, { defaultValue: 50, min: 1, max: 100 });
  const sortField = allowedAnalyticsSortFields.has(sortBy)
    ? sortBy
    : 'totalClicks';

  return findAllAnalytics({
    sortBy: sortField,
    take,
  });
};

export const getClicksForJob = async (jobId, { limit, offset }) => {
  const jobIdString = String(jobId);
  const take = sanitizeNumber(limit, { defaultValue: 50, min: 1, max: 100 });
  const skip = sanitizeNumber(offset, { defaultValue: 0, min: 0 });

  const [clicks, total] = await Promise.all([
    findClicksByJob(jobIdString, { take, skip }),
    countClicksByJob(jobIdString),
  ]);

  return {
    clicks,
    pagination: {
      total,
      limit: take,
      offset: skip,
    },
  };
};
