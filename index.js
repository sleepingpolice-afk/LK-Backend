import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import rateLimit from "express-rate-limit";

// Load environment variables
dotenv.config();

// Initialize Prisma Client
const prisma = new PrismaClient({
  log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
});

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || "*",
  methods: ["GET", "POST"],
  credentials: true,
}));
app.use(express.json());

// Rate limiting untuk mencegah spam
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 menit
  max: 100, // max 100 requests per windowMs
  message: "Too many requests from this IP, please try again later.",
});
app.use("/api/", limiter);

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ============================================
// JOB ENDPOINTS
// ============================================

// GET /api/jobs - Get all jobs
app.get("/api/jobs", async (req, res) => {
  try {
    const { limit = 50, offset = 0, company, tech } = req.query;

    const where = {};
    if (company) {
      where.company = company;
    }
    if (tech) {
      where.tech = { hasSome: [tech] };
    }

    const jobs = await prisma.job.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: parseInt(limit),
      skip: parseInt(offset),
      select: {
        id: true,
        slug: true,
        title: true,
        company: true,
        salary: true,
        tech: true,
        image: true,
        applyUrl: true,
        createdAt: true,
        analytics: true,
      },
    });

    const total = await prisma.job.count({ where });

    res.json({
      success: true,
      data: jobs,
      pagination: {
        total,
        limit: parseInt(limit),
        offset: parseInt(offset),
      },
    });
  } catch (error) {
    console.error("❌ Error fetching jobs:", error);
    res.status(500).json({
      error: "Internal server error",
      message: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

// GET /api/jobs/:slug - Get job by slug
app.get("/api/jobs/:slug", async (req, res) => {
  try {
    const { slug } = req.params;

    const job = await prisma.job.findUnique({
      where: { slug },
      include: {
        analytics: true,
      },
    });

    if (!job) {
      return res.status(404).json({
        error: "Job not found",
      });
    }

    res.json({
      success: true,
      data: job,
    });
  } catch (error) {
    console.error("❌ Error fetching job:", error);
    res.status(500).json({
      error: "Internal server error",
      message: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

// ============================================
// CLICK TRACKING ENDPOINTS
// ============================================

// POST /api/click - Record apply button click
app.post("/api/click", async (req, res) => {
  try {
    const { jobId, jobName } = req.body;

    // Validasi input
    if (!jobId) {
      return res.status(400).json({ 
        error: "jobId is required" 
      });
    }

    // Convert jobId to proper types
    const jobIdInt = parseInt(jobId);
    const jobIdString = String(jobId);

    // Simpan click event ke database
    const clickEvent = await prisma.clickEvent.create({
      data: {
        jobId: jobIdString,
        jobName: jobName || "Unknown Job",
      },
    });

    // Update job analytics
    await prisma.jobAnalytics.upsert({
      where: { jobId: jobIdInt },
      create: {
        jobId: jobIdInt,
        totalClicks: 1,
        uniqueUsers: 1, // Simplified: setiap click = 1 user
        lastClickAt: new Date(),
      },
      update: {
        totalClicks: { increment: 1 },
        lastClickAt: new Date(),
      },
    });

    console.log(`✅ Click recorded: Job ${jobId} - ${jobName || "Unknown"}`);

    res.status(201).json({
      success: true,
      message: "Click recorded successfully",
      data: {
        id: clickEvent.id,
        jobId: clickEvent.jobId,
        jobName: clickEvent.jobName,
        timestamp: clickEvent.createdAt,
      },
    });
  } catch (error) {
    console.error("❌ Error recording click:", error);
    res.status(500).json({
      error: "Internal server error",
      message: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

// GET /api/analytics/:jobId - Get analytics untuk specific job
app.get("/api/analytics/:jobId", async (req, res) => {
  try {
    const { jobId } = req.params;
    const jobIdInt = parseInt(jobId);

    const analytics = await prisma.jobAnalytics.findUnique({
      where: { jobId: jobIdInt },
    });

    if (!analytics) {
      return res.status(404).json({
        error: "Analytics not found for this job",
      });
    }

    // Get click history (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentClicks = await prisma.clickEvent.findMany({
      where: {
        jobId: String(jobIdInt),
        createdAt: { gte: thirtyDaysAgo },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    res.json({
      success: true,
      data: {
        jobId,
        totalClicks: analytics.totalClicks,
        uniqueUsers: analytics.uniqueUsers,
        lastClickAt: analytics.lastClickAt,
        recentClicks: recentClicks.map(click => ({
          id: click.id,
          jobName: click.jobName,
          timestamp: click.createdAt,
        })),
      },
    });
  } catch (error) {
    console.error("❌ Error fetching analytics:", error);
    res.status(500).json({
      error: "Internal server error",
      message: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

// GET /api/analytics - Get analytics untuk semua jobs
app.get("/api/analytics", async (req, res) => {
  try {
    const { limit = 50, sortBy = "totalClicks" } = req.query;

    const allAnalytics = await prisma.jobAnalytics.findMany({
      orderBy: { [sortBy]: "desc" },
      take: parseInt(limit),
    });

    res.json({
      success: true,
      data: allAnalytics,
      count: allAnalytics.length,
    });
  } catch (error) {
    console.error("❌ Error fetching all analytics:", error);
    res.status(500).json({
      error: "Internal server error",
      message: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

// GET /api/clicks/:jobId - Get raw click events untuk specific job
app.get("/api/clicks/:jobId", async (req, res) => {
  try {
    const { jobId } = req.params;
    const { limit = 50, offset = 0 } = req.query;
    const jobIdString = String(jobId);

    const clicks = await prisma.clickEvent.findMany({
      where: { jobId: jobIdString },
      orderBy: { createdAt: "desc" },
      take: parseInt(limit),
      skip: parseInt(offset),
    });

    const total = await prisma.clickEvent.count({
      where: { jobId: jobIdString },
    });

    res.json({
      success: true,
      data: clicks,
      pagination: {
        total,
        limit: parseInt(limit),
        offset: parseInt(offset),
      },
    });
  } catch (error) {
    console.error("❌ Error fetching clicks:", error);
    res.status(500).json({
      error: "Internal server error",
      message: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

// Error handler
app.use((err, req, res, next) => {
  console.error("❌ Unhandled error:", err);
  res.status(500).json({
    error: "Internal server error",
    message: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

// Graceful shutdown
const gracefulShutdown = async () => {
  console.log("\n🔄 Shutting down gracefully...");
  await prisma.$disconnect();
  process.exit(0);
};

process.on("SIGINT", gracefulShutdown);
process.on("SIGTERM", gracefulShutdown);

// Start server
app.listen(PORT, () => {
  console.log(`✅ LintasKode Backend running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || "development"}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/health`);
});

