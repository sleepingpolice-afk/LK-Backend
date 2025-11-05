import { PrismaClient } from '@prisma/client';
import jobsData from '../data/jobs.json' assert { type: 'json' };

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

  console.log('🎉 Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

