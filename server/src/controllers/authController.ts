import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import { User } from '../models/User';
import { Transaction } from '../models/Transaction';
import { AuthRequest, signToken } from '../middleware/auth';
import { env, isGoogleOAuthConfigured } from '../config/env';
import { sendPasswordResetEmail } from '../utils/email';

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(24, 'Username must be at most 24 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username may only contain letters, numbers, and underscores'),
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

function authCookieOptions() {
  const isProd = env.nodeEnv === 'production';
  return {
    httpOnly: true,
    sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
    secure: isProd,
  };
}

function setAuthCookie(res: Response, token: string) {
  res.cookie('shatranj_token', token, {
    ...authCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export async function register(req: Request, res: Response): Promise<void> {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message });
      return;
    }

    const { username, password } = parsed.data;
    const email = parsed.data.email.toLowerCase();

    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const existingUser = await User.findOne({
      username: { $regex: new RegExp(`^${username}$`, 'i') },
    });
    if (existingUser) {
      res.status(409).json({ error: 'That royal username is already taken.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      username,
      email,
      passwordHash,
      royalCoins: 1000,
      ownedPieces: ['royal-gold'],
      ownedBoardThemes: ['royal-wooden'],
      equippedPieceSet: 'royal-gold',
      equippedBoardTheme: 'royal-wooden',
    });

    await Transaction.create({
      userId: user._id,
      type: 'daily_reward',
      amount: 1000,
      balanceAfter: 1000,
      description: 'Royal Welcome Treasury Bonus',
    });

    const token = signToken(user._id.toString());
    setAuthCookie(res, token);

    res.status(201).json({
      token,
      user: (user as any).toPublicProfile(),
    });
  } catch (err: any) {
    console.error('[Auth] Register error:', err);
    res.status(500).json({ error: 'Unable to create account. Please try again.' });
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid email and password.' });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const user = await User.findOne({ email });
    if (!user || !user.passwordHash) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken(user._id.toString());
    setAuthCookie(res, token);

    res.json({
      token,
      user: (user as any).toPublicProfile(),
    });
  } catch (err) {
    console.error('[Auth] Login error:', err);
    res.status(500).json({ error: 'Unable to sign in right now.' });
  }
}

export async function logout(_req: Request, res: Response): Promise<void> {
  res.clearCookie('shatranj_token', authCookieOptions());
  res.json({ message: 'Signed out successfully.' });
}

export async function me(req: AuthRequest, res: Response): Promise<void> {
  res.json({
    user: (req.user as any).toPublicProfile(),
    googleOAuthEnabled: isGoogleOAuthConfigured,
  });
}

export async function authStatus(_req: Request, res: Response): Promise<void> {
  res.json({
    googleOAuthEnabled: isGoogleOAuthConfigured,
  });
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email) {
      res.status(400).json({ error: 'Please provide your email address.' });
      return;
    }

    const user = await User.findOne({ email });
    if (!user) {
      res.json({
        message: 'If an account with that email exists, a reset link has been prepared.',
      });
      return;
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();

    const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`;
    const sent = await sendPasswordResetEmail(email, resetUrl);

    res.json({
      message: sent
        ? 'A password reset link has been dispatched to your email.'
        : 'SMTP email is not configured on this server; use the reset link logged in server console or provided in dev mode.',
      ...(env.nodeEnv !== 'production' && !sent ? { devResetUrl: resetUrl } : {}),
    });
  } catch (err) {
    console.error('[Auth] Forgot password error:', err);
    res.status(500).json({ error: 'Unable to process password reset.' });
  }
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  try {
    const token = String(req.body?.token || '').trim();
    const password = String(req.body?.password || '');

    if (!token || password.length < 6) {
      res.status(400).json({ error: 'Valid reset token and password (min 6 chars) required.' });
      return;
    }

    const hashed = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      res.status(400).json({ error: 'Reset token is invalid or has expired.' });
      return;
    }

    user.passwordHash = await bcrypt.hash(password, 10);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: 'Your royal password has been updated. Please sign in.' });
  } catch (err) {
    console.error('[Auth] Reset password error:', err);
    res.status(500).json({ error: 'Unable to reset password.' });
  }
}

export async function changePassword(req: AuthRequest, res: Response): Promise<void> {
  try {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');

    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: 'Current password and new password are required.' });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }
    if (currentPassword === newPassword) {
      res.status(400).json({ error: 'New password must be different from your current password.' });
      return;
    }

    const user = await User.findById(req.user!._id);
    if (!user || !user.passwordHash) {
      res.status(400).json({ error: 'Password change is unavailable for this account.' });
      return;
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: 'Password updated successfully!' });
  } catch (err) {
    console.error('[Auth] Change password error:', err);
    res.status(500).json({ error: 'Unable to change password right now.' });
  }
}

export async function googleCallback(req: Request, res: Response): Promise<void> {
  const user = req.user as any;
  if (!user) {
    res.redirect(`${env.clientUrl}/login?error=google_failed`);
    return;
  }
  const token = signToken(user._id.toString());
  setAuthCookie(res, token);
  res.redirect(`${env.clientUrl}/login?token=${token}`);
}
