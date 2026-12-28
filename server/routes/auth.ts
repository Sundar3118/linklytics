import { Router, type Request, type Response, type NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.ts';
import { requireAuth, signAuthToken, type AuthenticatedRequest } from '../middleware/auth.ts';
import { requireDatabase } from '../middleware/dbGuard.ts';
import { authLimiter } from '../middleware/rateLimit.ts';
import { HttpError } from '../middleware/errorHandler.ts';

const router = Router();

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(80, 'Name cannot exceed 80 characters.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Enter a valid email address.')
    .max(160, 'Email cannot exceed 160 characters.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password cannot exceed 128 characters.'),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.').max(128),
});

const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(80, 'Name cannot exceed 80 characters.'),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.').max(128),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters.')
    .max(128, 'New password cannot exceed 128 characters.'),
});

function serializeUser(user: { _id: unknown; name: string; email: string; createdAt: Date }) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

router.post(
  '/register',
  authLimiter,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = registerSchema.parse(req.body);
      const existing = await User.findOne({ email: parsed.email }).lean();
      if (existing) {
        throw new HttpError(409, 'An account with this email already exists.');
      }

      const passwordHash = await bcrypt.hash(parsed.password, 12);
      const user = await User.create({
        name: parsed.name,
        email: parsed.email,
        passwordHash,
      });

      const token = signAuthToken({
        userId: String(user._id),
        email: user.email,
      });

      res.status(201).json({
        token,
        user: serializeUser(user),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/login',
  authLimiter,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = loginSchema.parse(req.body);
      const user = await User.findOne({ email: parsed.email }).select('+passwordHash');
      if (!user) {
        throw new HttpError(401, 'Invalid email or password.');
      }

      const valid = await bcrypt.compare(parsed.password, user.passwordHash);
      if (!valid) {
        throw new HttpError(401, 'Invalid email or password.');
      }

      const token = signAuthToken({
        userId: String(user._id),
        email: user.email,
      });

      res.json({
        token,
        user: serializeUser(user),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/logout', (_req: Request, res: Response) => {
  res.json({ message: 'Signed out successfully.' });
});

router.get(
  '/me',
  requireAuth,
  requireDatabase,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const user = await User.findById(req.user!.userId).lean();
      if (!user) {
        throw new HttpError(401, 'Account not found. Please sign in again.');
      }
      res.json({ user: serializeUser(user) });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/profile',
  requireAuth,
  requireDatabase,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const parsed = profileSchema.parse(req.body);
      const user = await User.findByIdAndUpdate(
        req.user!.userId,
        { $set: { name: parsed.name } },
        { new: true, runValidators: true }
      ).lean();

      if (!user) {
        throw new HttpError(404, 'Account not found.');
      }

      res.json({ user: serializeUser(user) });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/password',
  authLimiter,
  requireAuth,
  requireDatabase,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const parsed = passwordSchema.parse(req.body);
      const user = await User.findById(req.user!.userId).select('+passwordHash');
      if (!user) {
        throw new HttpError(404, 'Account not found.');
      }

      const valid = await bcrypt.compare(parsed.currentPassword, user.passwordHash);
      if (!valid) {
        throw new HttpError(400, 'Your current password is incorrect.');
      }

      if (parsed.currentPassword === parsed.newPassword) {
        throw new HttpError(400, 'New password must be different from your current password.');
      }

      user.passwordHash = await bcrypt.hash(parsed.newPassword, 12);
      await user.save();

      res.json({ message: 'Password updated successfully.' });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
