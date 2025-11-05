const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const sgMail = require('../config/sendgrid'); // Assuming this path is correct
//const sgMail = require('@sendgrid/mail');
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

const prisma = new PrismaClient();

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET;
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET;
const SENDGRID_VERIFIED_SENDER = process.env.SENDGRID_VERIFIED_SENDER;

const register = async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Missing name, email, or password' });
  }

  // Find user in the DATABASE
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    return res.status(400).json({ error: 'Email already in use' });
  }

  const saltRounds = 10;
  const hashedPassword = await bcrypt.hash(password, saltRounds);
  const verificationToken = crypto.randomBytes(32).toString('hex');
  const tokenExpires = new Date(Date.now() + 3600 * 1000); // 1 hour from now

  try {
    // We only create the User and Token at first.
    // The UserProfile is created *after* email verification.
    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: email,
          password_hash: hashedPassword,
        },
      });

      await tx.emailVerificationToken.create({
        data: {
          userId: newUser.id,
          token: verificationToken,
          expiresAt: tokenExpires,
        },
      });
      
      // Stash the original name for the verification step
      await tx.user.update({
        where: { id: newUser.id },
        data: { nameForVerification: name },
      });

      return newUser;
    });

    // Send verification email
    const verificationUrl = `http://localhost:4000/api/verify?token=${verificationToken}`;
    const msg = {
      to: email,
      from: SENDGRID_VERIFIED_SENDER,
      subject: 'Verify Your Email Address',
      html: `<h2>Welcome, ${name}!</h2><p>Thanks for signing up. Please click the link below to verify your email:</p><a href="${verificationUrl}" style="padding: 10px 15px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px;">Verify My Email</a><p>Or copy and paste this link:</p><p>${verificationUrl}</p>`,
    };
    await sgMail.send(msg);

    const payload = { userId: user.id, name: name };
    const accessToken = jwt.sign(payload, ACCESS_TOKEN_SECRET, { expiresIn: '15s' });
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

// 2. REFACTORED VERIFY
const verify = async (req, res) => {
  const { token } = req.query;
  if (!token) {
    return res.status(400).send('Verification token is missing.');
  }

  try {
    // Find the token in the *token table*
    const tokenRecord = await prisma.emailVerificationToken.findUnique({
      where: { token: token },
    });

    // Check if token is valid, not used, and not expired
    if (!tokenRecord || tokenRecord.isUsed || tokenRecord.expiresAt < new Date()) {
      return res.status(400).send('Invalid or expired verification token.');
    }

    
    // Mark user as verified, create their profile, and mark token as used
    await prisma.$transaction(async (tx) => {
      // 1. Find the user to get their original name
      const user = await tx.user.findUnique({
        where: { id: tokenRecord.userId },
        select: { nameForVerification: true } // Select only the name
      });

      if (!user || !user.nameForVerification) {
        throw new Error("User or original name not found for verification.");
      }

      // 2. Update user to be verified
      await tx.user.update({
        where: { id: tokenRecord.userId },
        data: { emailVerified: true },
      });

      // 3. Create the user profile with the stored name
      await tx.userProfile.create({
        data: {
          userId: tokenRecord.userId,
          username: user.nameForVerification, // Use the name from registration
        },
      });

      // 4. Mark the token as used
      await tx.emailVerificationToken.update({
        where: { id: tokenRecord.id },
        data: { isUsed: true },
      });
    });

    res.redirect('http://localhost:3000/login');
  } catch (error) {
    console.error('Verification failed:', error);
    res.status(500).send('Email verification failed.');
  }
};

const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Missing email or password' });
  }

  // Find user in the DATABASE
  const user = await prisma.user.findUnique({
    where: { email: email },
    include: {
      profile: true,
    },
  });

  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const name = user.profile ? user.profile.username : user.email;

  const payload = { userId: user.id, name: name };
  const accessToken = jwt.sign(payload, ACCESS_TOKEN_SECRET, { expiresIn: '15s' });
  const refreshToken = jwt.sign(payload, REFRESH_TOKEN_SECRET, { expiresIn: '7d' });

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    sameSite: 'strict',
  });

  res.json({
    accessToken,
    user: { id: user.id, email: user.email, name: name, emailVerified: user.emailVerified }
  });
};


// const refresh = (req, res) => {
//   const token = req.cookies.refreshToken;
//   if (!token) return res.status(401).json({ error: 'No refresh token' });

//   try {
//     const payload = jwt.verify(token, REFRESH_TOKEN_SECRET);

//     const newAccessToken = jwt.sign({ userId: payload.userId, name: payload.name }, ACCESS_TOKEN_SECRET, { expiresIn: '15m' });
//     res.json({ accessToken: newAccessToken });
//   } catch (err) {
//     return res.status(403).json({ error: 'Invalid refresh token' });
//   }
// };

const refresh = async (req, res) => {
  const token = req.cookies.refreshToken;
  if (!token) return res.status(401).json({ error: 'No refresh token' });

  try {
    const payload = jwt.verify(token, REFRESH_TOKEN_SECRET);

    const user = await prisma.user.findUnique({
      where: {
        id: payload.userId,
      },
    });

    if (!user) {
      // clear bad cookies
      res.clearCookie('refreshToken'); 
      return res.status(403).json({ error: 'User no longer exists' });
    }

    const name = user.profile ? user.profile.username : user.nameForVerification;
    const newAccessToken = jwt.sign({ userId: user.id, name: name }, ACCESS_TOKEN_SECRET, { expiresIn: '15s' });
    
    res.json({ accessToken: newAccessToken });
  } catch (err) {
    // This catches invalid signature, expired token, etc.
    res.clearCookie('refreshToken'); // Also good to clear it here
    return res.status(403).json({ error: 'Invalid refresh token' });
  }
};

const logout = (req, res) => {
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  });
  res.json({ message: 'Logged out' });
};

const getMe = async (req, res) => {
  try {
    // req.user contains { userId, name } from the JWT payload
    // Fetch the full user data from the database
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      include: {
        profile: true,
      },
    });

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

module.exports = {
  register,
  verify,
  login,
  refresh,
  logout,
  getMe,
};