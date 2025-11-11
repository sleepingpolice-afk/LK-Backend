import prisma from '../database/prisma.js';

export const findProfileByUserId = (userId) => {
    return prisma.userProfile.findUnique({
        where: { userId },
    });
};

export const upsertUserProfile = (userId, data) => {
    return prisma.userProfile.upsert({
        where: {
        userId: userId,
        },
        update: {
        username: data.username,
        bio: data.bio,
        location: data.location,
        },
        create: {
        userId: userId,
        username: data.username,
        bio: data.bio,
        location: data.location,
        },
  });
};