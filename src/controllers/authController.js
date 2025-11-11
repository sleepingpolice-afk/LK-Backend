// NO MORE DYNAMIC IMPORTS! We can use clean top-level imports now.
import * as authRepository from '../repositories/authRepository.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import sgMail from '../config/sendgrid.js';

sgMail.setApiKey(process.env.SENDGRID_API_KEY);

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET;
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET;
const SENDGRID_VERIFIED_SENDER = process.env.SENDGRID_VERIFIED_SENDER;

export const register = async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Missing name, email, or password' });
  }

  try {
    const existingUser = await authRepository.findUserByEmailWithProfile(email);
    if (existingUser) {
      return res.status(400).json({ error: 'Email already in use' });
    }

    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const tokenExpires = new Date(Date.now() + 3600 * 1000);

    const user = await authRepository.createUserAndToken({
      email,
      hashedPassword,
      verificationToken,
      tokenExpires,
      name,
    });

    const verificationUrl = `http://localhost:4001/api/auth/verify?token=${verificationToken}`;
    
    const msg = {
      to: email,
      from: SENDGRID_VERIFIED_SENDER, // <-- THERE IT IS. No more warning.
      subject: 'Verify Your Email Address',
      html: `<h2>Welcome, ${name}!</h2><p>Thanks for signing up. Please click the link below to verify your email:</p><a href="${verificationUrl}" style="padding: 10px 15px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px;">Verify My Email</a><p>Or copy and paste this link:</p><p>${verificationUrl}</p>`,
    };
    await sgMail.send(msg);

    const payload = { userId: user.id, name: name };
    const accessToken = jwt.sign(payload, ACCESS_TOKEN_SECRET, { expiresIn: '15m' }); // Test if it actually expires or not
    const refreshToken = jwt.sign(payload, REFRESH_TOKEN_SECRET, { expiresIn: '7d' });
    
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: 'strict',
    });

    res.status(201).json({
      accessToken,
      user: { id: user.id, email: user.email, name: name, message: "Registration successful. Please check your email to verify." }
    });
  } catch (error) {
    console.error('Registration failed:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
};

export const verify = async (req, res) => {
  const { token } = req.query;
  if (!token) return res.status(400).send('Verification token is missing.');

  try {
    const tokenRecord = await authRepository.findVerificationToken(token);
    if (!tokenRecord || tokenRecord.isUsed || tokenRecord.expiresAt < new Date()) {
      return res.status(400).send('Invalid or expired verification token.');
    }
    
    // Call the repository to do the transaction
    await authRepository.activateUserAndCreateProfile(tokenRecord);

    res.redirect('http://localhost:3000/login');
  } catch (error) {
    console.error('Verification failed:', error);
    res.status(500).send('Email verification failed.');
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Missing email or password' });
  }

  const user = await authRepository.findUserByEmailWithProfile(email);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const name = user.profile ? user.profile.username : user.email;
  const payload = { userId: user.id, name: name };
  const accessToken = jwt.sign(payload, ACCESS_TOKEN_SECRET, { expiresIn: '15m' });
  const refreshToken = jwt.sign(payload, REFRESH_TOKEN_SECRET, { expiresIn: '7d' });

  res.cookie('refreshToken', refreshToken, { 
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.json({
    accessToken,
    user: { id: user.id, email: user.email, name: name, emailVerified: user.emailVerified }
  });
};

export const refresh = async (req, res) => {
  const token = req.cookies.refreshToken;
  if (!token) return res.status(401).json({ error: 'No refresh token' });

  try {
    const payload = jwt.verify(token, REFRESH_TOKEN_SECRET);
    const user = await authRepository.findUserByIdWithProfile(payload.userId);

    if (!user) {
      res.clearCookie('refreshToken'); 
      return res.status(403).json({ error: 'User no longer exists' });
    }

    const name = user.profile ? user.profile.username : user.nameForVerification;
    const newAccessToken = jwt.sign({ userId: user.id, name: name }, ACCESS_TOKEN_SECRET, { expiresIn: '15m' });
    
    res.json({ accessToken: newAccessToken });
  } catch (err) {
    res.clearCookie('refreshToken'); 
    return res.status(403).json({ error: 'Invalid refresh token' });
  }
};

export const logout = (req, res) => {
  res.clearCookie('refreshToken', { /* ... cookie options ... */ });
  res.json({ message: 'Logged out' });
};

export const getMe = async (req, res) => {
  try {
    const user = await authRepository.findUserByIdWithProfile(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const name = user.profile ? user.profile.username : user.email;
    res.json({ 
      user: { 
        id: user.id, 
        email: user.email, 
        name: name,
        emailVerified: user.emailVerified
      } 
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};