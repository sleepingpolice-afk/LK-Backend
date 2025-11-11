// damn what a weird name but i guess ok to prevent confusion
import prisma from '../database/prisma.js';

// finds a valid password reset token
export const findToken = (token) => {
    return prisma.passwordReset.findFirst({
        where: {
        token: token,
        isUsed: false,
        expiresAt: {
            gt: new Date(), // 'gt' = greater than
        },
        },
    });
};

// Creates a new token for a user
export const createToken = (userId, token, expiresAt) => {
    return prisma.passwordReset.create({
        data: {
        userId: userId,
        token: token,
        expiresAt: expiresAt,
        },
    });
};

export const resetPasswordAndUseToken = (tokenId, userId, newPasswordHash) => {
    return prisma.$transaction([
        // Update the user's password
        prisma.user.update({
        where: { id: userId },
        data: { password_hash: newPasswordHash },
        }),
        
        // Mark the token as used so it can't be used again
        prisma.passwordReset.update({
        where: { id: tokenId },
        data: { isUsed: true },
        }),
    ]);
};

export const findUserPasswordHash = (userId) => {
    return prisma.user.findUnique({
        where: { id: userId },
        select: { password_hash: true }, // Only select the hash for security
    });
};

export const updateUserPassword = (userId, newPasswordHash) => {
    return prisma.user.update({
        where: { id: userId },
        data: { password_hash: newPasswordHash },
    });
};