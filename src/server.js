import http from 'http';

import { createApp } from './app.js';
import { env } from './config/env.js';
import prisma from './database/prisma.js';

const app = createApp();
const server = http.createServer(app);

server.listen(env.port, () => {
  console.log(`✅ LintasKode Backend running on port ${env.port}`);
  console.log(`📊 Environment: ${env.nodeEnv}`);
  console.log(`🔗 Health check: http://localhost:${env.port}/health`);
});

const gracefulShutdown = async () => {
  console.log('\n🔄 Shutting down gracefully...');

  server.close(() => {
    console.log('🛑 HTTP server closed');
  });

  await prisma.$disconnect();
  process.exit(0);
};

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);
