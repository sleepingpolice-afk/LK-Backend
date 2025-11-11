import prisma from '../database/prisma.js';

export const findUserByEmailWithProfile = (email) => {
    return prisma.user.findUnique({
        where: { email: email },
        include: {
        profile: true,
        },
    });
};

export const findUserByIdWithProfile = (userId) => {
    return prisma.user.findUnique({
        where: { id: userId },
        include: {
        profile: true,
        },
    });
};

export const createUserAndToken = (data) => {
    const { email, hashedPassword, verificationToken, tokenExpires, name } = data;
    
    return prisma.$transaction(async (tx) => {
        const newUser = await tx.user.create({
        data: {
            email: email,
            password_hash: hashedPassword,
            nameForVerification: name, // Store the name
        },
        });

        await tx.emailVerificationToken.create({
        data: {
            userId: newUser.id,
            token: verificationToken,
            expiresAt: tokenExpires,
        },
        });

        return newUser;
    });
};

export const findVerificationToken = (token) => {
    return prisma.emailVerificationToken.findUnique({
        where: { token: token },
    });
};

// Activates a user in a transaction
export const activateUserAndCreateProfile = (tokenRecord) => {
        return prisma.$transaction(async (tx) => {
        const user = await tx.user.findUnique({
        where: { id: tokenRecord.userId },
        select: { nameForVerification: true },
        });

        if (!user || !user.nameForVerification) {
        throw new Error("User or original name not found for verification.");
        }

        await tx.user.update({
        where: { id: tokenRecord.userId },
        data: { emailVerified: true },
        });

        await tx.userProfile.create({
        data: {
            userId: tokenRecord.userId,
            username: user.nameForVerification,
        },
        });

        await tx.emailVerificationToken.update({
        where: { id: tokenRecord.id },
        data: { isUsed: true },
        });
    });
};