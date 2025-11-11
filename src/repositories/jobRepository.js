import prisma from '../database/prisma.js';

export const findJobs = (where, { take, skip }) =>
  prisma.job.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take,
    skip,
    select: {
      id: true,
      slug: true,
      title: true,
      company: true,
      salary: true,
      tech: true,
      image: true,
      applyUrl: true,
      markdown: true, // lupa ditambahin dro?
      createdAt: true,
      analytics: true,
    },
  });

export const countJobs = (where) => prisma.job.count({ where });

export const findJobBySlug = (slug) =>
  prisma.job.findUnique({
    where: { slug },
    include: { analytics: true },
  });
