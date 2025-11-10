import prisma from '../database/prisma.js';

export const createClickEvent = (data) =>
  prisma.clickEvent.create({ data });

export const findRecentClicks = (jobId, { gte, take }) =>
  prisma.clickEvent.findMany({
    where: { jobId, ...(gte ? { createdAt: { gte } } : {}) },
    orderBy: { createdAt: 'desc' },
    take,
  });

export const findClicksByJob = (jobId, { take, skip }) =>
  prisma.clickEvent.findMany({
    where: { jobId },
    orderBy: { createdAt: 'desc' },
    take,
    skip,
  });

export const countClicksByJob = (jobId) =>
  prisma.clickEvent.count({ where: { jobId } });
