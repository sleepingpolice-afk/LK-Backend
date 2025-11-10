import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load JSON files
const jobsData = JSON.parse(
  readFileSync(join(__dirname, '../data/jobs.json'), 'utf-8')
);

const articlesData = JSON.parse(
  readFileSync(join(__dirname, '../data/articles.json'), 'utf-8')
);

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Create jobs
  console.log(`📝 Creating ${jobsData.length} jobs...`);
  
  for (const job of jobsData) {
    await prisma.job.upsert({
      where: { id: job.id },
      update: {
        title: job.title,
        company: job.company,
        salary: job.salary || null,
        tech: job.tech,
        image: job.image || null,
        applyUrl: job.applyUrl,
        markdown: job.markdown,
        updatedAt: new Date(),
      },
      create: {
        id: job.id,
        slug: job.slug,
        title: job.title,
        company: job.company,
        salary: job.salary || null,
        tech: job.tech,
        image: job.image || null,
        applyUrl: job.applyUrl,
        markdown: job.markdown,
      },
    });
    console.log(`✅ Created/Updated job: ${job.title} at ${job.company}`);
  }

  // Create articles
  console.log(`\n📰 Creating ${articlesData.length} articles...`);
  
  for (const article of articlesData) {
    await prisma.article.upsert({
      where: { id: article.id },
      update: {
        slug: article.slug,
        title: article.title,
        content: article.content,
        contentType: article.contentType,
        createdAt: new Date(article.created_at),
        updatedAt: new Date(),
      },
      create: {
        id: article.id,
        slug: article.slug,
        title: article.title,
        content: article.content,
        contentType: article.contentType,
        createdAt: new Date(article.created_at),
      },
    });
    console.log(`✅ Created/Updated article: ${article.title}`);
  }

  console.log('\n🎉 Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

