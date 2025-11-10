import prisma from '../database/prisma.js';

export const findAnalyticsByJobId = (jobId) =>
  prisma.jobAnalytics.findUnique({ where: { jobId } });

export const upsertJobAnalytics = (jobId, { createData, updateData }) =>
  prisma.jobAnalytics.upsert({
    where: { jobId },
    create: { jobId, ...createData },
    update: updateData,
  });

export const findAllAnalytics = ({ sortBy, take }) =>
  prisma.jobAnalytics.findMany({
    orderBy: { [sortBy]: 'desc' },
    take,
  });
