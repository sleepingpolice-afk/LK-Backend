import { PrismaClient } from '@prisma/client';
// import { env } from '../config/env.js'; // commented out sementara

// const prisma = new PrismaClient({
//   log: env.nodeEnv === 'development' ? ['query', 'error', 'warn'] : ['error'],
// });

// Temporarily disabled above code due to unecessary separation of config. Above code in this file only calls nodeEnv from env.js instead of the whole structure.

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

export default prisma;

