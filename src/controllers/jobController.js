import { getJobs, getJobBySlug } from '../services/jobService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getJobsHandler = asyncHandler(async (req, res) => {
  const { jobs, pagination } = await getJobs(req.query);

  res.json({
    success: true,
    data: jobs,
    pagination,
  });
});

export const getJobBySlugHandler = asyncHandler(async (req, res) => {
  const job = await getJobBySlug(req.params.slug);

  res.json({
    success: true,
    data: job,
  });
});
