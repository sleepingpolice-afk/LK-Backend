// damn what a weird name but i guess ok to prevent confusion
import * as passwordRepository from '../repositories/passwordRepository.js';
import * as authRepository from '../repositories/authRepository.js'; 
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import sgMail from '../config/sendgrid.js';

const SENDGRID_VERIFIED_SENDER = process.env.SENDGRID_VERIFIED_SENDER;

export const requestPasswordReset = async (req, res) => {
    const { email } = req.body;
    
    try {
        const user = await authRepository.findUserByEmailWithProfile(email);

        if (user) {
            const token = crypto.randomBytes(32).toString('hex');
            const expiresAt = new Date(Date.now() + 3600 * 1000); // 1 hour

            await passwordRepository.createToken(user.id, token, expiresAt);

            // Your frontend page for resetting the password
            const resetUrl = `http://localhost:3000/reset-password?token=${token}`; 

            const msg = {
                to: user.email,
                from: SENDGRID_VERIFIED_SENDER,
                subject: 'LintasKode Password Reset Request',
                html: `<p>Congratulations! You just requested a password reset. Click the link below to set a new password:</p>
                    <a href="${resetUrl}" style="padding: 10px 15px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px;">Reset Password</a>
                    <p>This link will expire in 1 hour.</p>
                    <p>If you did not request this, you can ignore this email in your trash.</p>`,
            };
            
            await sgMail.send(msg);
        }
    } catch (err) {
        console.error("Error in requestPasswordReset:", err);
        // Even if it fails, don't tell the user.
    }

    res.json({ message: 'If an account with that email exists, a reset link has been sent.' });
};


export const resetPassword = async (req, res) => {
    const { token, password } = req.body;

    if (!token || !password) {
        return res.status(400).json({ error: 'Token and password are required.' });
    }

    try {
        const tokenRecord = await passwordRepository.findToken(token);

        if (!tokenRecord) {
        return res.status(400).json({ error: 'Invalid or expired token.' });
        }

        // Hash the new password
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Use the repository to do the transaction
        await passwordRepository.resetPasswordAndUseToken(
        tokenRecord.id,
        tokenRecord.userId,
        hashedPassword
        );

        res.json({ success: true, message: 'Password has been reset successfully.' });

    } catch (err) {
        console.error("Error in resetPassword:", err);
        res.status(500).json({ error: 'An error occurred while resetting the password.' });
    }
};

export const changePassword = async (req, res) => {
    const { userId } = req.user;
    
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: 'Current and new passwords are required.' });
    }

    try {
        const user = await passwordRepository.findUserPasswordHash(userId);
        if (!user) {
        return res.status(404).json({ error: 'User not found.' });
        }

        const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
        if (!isMatch) {
        return res.status(401).json({ error: 'Incorrect current password.' });
        }

        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

        await passwordRepository.updateUserPassword(userId, hashedPassword);

        res.json({ success: true, message: 'Password changed successfully.' });

    } catch (err) {
        console.error("Error in changePassword:", err);
        res.status(500).json({ error: 'An error occurred while changing the password.' });
    }
};