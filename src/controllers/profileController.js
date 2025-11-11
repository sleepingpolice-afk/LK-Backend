import * as profileRepository from '../repositories/profileRepository.js';

// GET /api/auth/profile
export const getProfile = async (req, res) => {
    const { userId } = req.user; // From verifyJWT

    try {
        const profile = await profileRepository.findProfileByUserId(userId);
        if (!profile) {
        // User is real, but profile is empty
        return res.json({ success: true, profile: null });
        }
        res.json({ success: true, profile });
    } catch (error) {
        console.error('Get Profile failed:', error);
        res.status(500).json({ error: 'Failed to get profile' });
    }
};

// PUT /api/auth/profile
export const updateProfile = async (req, res) => {
    const { userId } = req.user; // From verifyJWT
    const { username, bio, location } = req.body;

    try {
        const updatedProfile = await profileRepository.upsertUserProfile(userId, {
        username,
        bio,
        location,
        });
        res.json({ success: true, profile: updatedProfile });
    } catch (error) {
        // This will catch Prisma errors, e.g., "username already taken"
        console.error('Update Profile failed:', error);
        if (error.code === 'P2002') { // Prisma unique constraint violation
        return res.status(400).json({ error: 'That username is already taken.' });
        }
        res.status(500).json({ error: 'Failed to update profile' });
    }
};