import { countJobs, findJobBySlug, findJobs } from '../repositories/jobRepository.js';
import { HttpError } from '../utils/httpError.js';

const sanitizeNumber = (value, { defaultValue, min, max }) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return defaultValue;
  const boundedMin = typeof min === 'number' ? Math.max(parsed, min) : parsed;
  const bounded = typeof max === 'number' ? Math.min(boundedMin, max) : boundedMin;
  return bounded;
};

const parseTechFilters = (tech) => {
  if (!tech) return [];
  if (Array.isArray(tech)) {
    return tech.map((item) => item.trim()).filter(Boolean);
  }
  return tech
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

export const getJobs = async ({ limit, offset, company, tech }) => {
  const take = sanitizeNumber(limit, { defaultValue: 50, min: 1, max: 100 });
  const skip = sanitizeNumber(offset, { defaultValue: 0, min: 0 });

  const where = {};
  if (company) {
    where.company = company;
  }

  const techFilters = parseTechFilters(tech);
  if (techFilters.length > 0) {
    where.tech = { hasSome: techFilters };
  }

  const [jobs, total] = await Promise.all([
    findJobs(where, { take, skip }),
    countJobs(where),
  ]);

  return {
    jobs,
    pagination: {
      total,
      limit: take,
      offset: skip,
    },
  };
};

export const getJobBySlug = async (slug) => {
  const job = await findJobBySlug(slug);

  if (!job) {
    throw new HttpError(404, 'Job not found');
  }

  return job;
};
