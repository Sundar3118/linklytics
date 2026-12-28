import { Router, type Response, type NextFunction, type Request } from 'express';
import mongoose from 'mongoose';
import QRCode from 'qrcode';
import { z } from 'zod';
import { Url } from '../models/Url.ts';
import { ClickEvent } from '../models/ClickEvent.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { requireDatabase } from '../middleware/dbGuard.ts';
import { createUrlLimiter } from '../middleware/rateLimit.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import {
  computeLinkStatus,
  escapeRegex,
  generateShortCode,
  getPublicBaseUrl,
  validateAlias,
  validateAndNormalizeUrl,
} from '../utils/url.ts';

const router = Router();

const createUrlSchema = z.object({
  originalUrl: z.string().trim().min(1, 'Destination URL is required.').max(2048),
  title: z.string().trim().max(120, 'Title cannot exceed 120 characters.').optional(),
  customAlias: z.string().trim().max(40).optional().or(z.literal('')),
  expiresAt: z.string().trim().nullable().optional().or(z.literal('')),
});

const updateUrlSchema = z.object({
  originalUrl: z.string().trim().min(1).max(2048).optional(),
  title: z.string().trim().max(120).optional(),
  customAlias: z.string().trim().max(40).optional().or(z.literal('')).nullable(),
  isActive: z.boolean().optional(),
  expiresAt: z.string().trim().nullable().optional().or(z.literal('')),
});

function serializeUrl(
  doc: {
    _id: mongoose.Types.ObjectId;
    ownerId: mongoose.Types.ObjectId;
    originalUrl: string;
    shortCode: string;
    customAlias: string | null;
    title: string;
    clickCount: number;
    isActive: boolean;
    expiresAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  },
  req: Request
) {
  const baseUrl = getPublicBaseUrl(req);
  return {
    id: String(doc._id),
    originalUrl: doc.originalUrl,
    shortCode: doc.shortCode,
    customAlias: doc.customAlias,
    shortUrl: `${baseUrl}/${doc.shortCode}`,
    title: doc.title || '',
    clickCount: doc.clickCount,
    isActive: doc.isActive,
    status: computeLinkStatus(doc),
    expiresAt: doc.expiresAt,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function parseExpiryDate(raw?: string | null): Date | null {
  if (!raw || raw.trim() === '') {
    return null;
  }
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) {
    throw new HttpError(400, 'Enter a valid expiration date and time.');
  }
  if (date.getTime() <= Date.now()) {
    throw new HttpError(400, 'Expiration date must be in the future.');
  }
  return date;
}

router.use(requireAuth, requireDatabase);

// GET /api/urls - Search, filter, sort, paginate current user's links
router.get('/', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const ownerId = new mongoose.Types.ObjectId(req.user!.userId);
    const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 120) : '';
    const status = typeof req.query.status === 'string' ? req.query.status : 'all';
    const sortKey = typeof req.query.sort === 'string' ? req.query.sort : 'newest';
    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(String(req.query.limit || '10'), 10) || 10));

    const now = new Date();
    const filter: Record<string, unknown> = { ownerId };

    if (search) {
      const safeRegex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { originalUrl: safeRegex },
        { shortCode: safeRegex },
        { title: safeRegex },
      ];
    }

    if (status === 'active') {
      filter.isActive = true;
      filter.$and = [
        {
          $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
        },
      ];
    } else if (status === 'expired') {
      filter.expiresAt = { $ne: null, $lte: now };
    } else if (status === 'inactive') {
      filter.isActive = false;
      filter.$and = [
        {
          $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
        },
      ];
    }

    const sortMap: Record<string, Record<string, 1 | -1>> = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      clicks_desc: { clickCount: -1, createdAt: -1 },
      clicks_asc: { clickCount: 1, createdAt: -1 },
    };
    const sortSpec = sortMap[sortKey] || sortMap.newest;

    const [total, docs] = await Promise.all([
      Url.countDocuments(filter),
      Url.find(filter)
        .sort(sortSpec)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    res.json({
      items: docs.map((doc) => serializeUrl(doc, req)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/urls - Create a new shortened URL
router.post(
  '/',
  createUrlLimiter,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const parsed = createUrlSchema.parse(req.body);
      const urlCheck = validateAndNormalizeUrl(parsed.originalUrl, req.get('host'));
      if (!urlCheck.valid || !urlCheck.url) {
        throw new HttpError(400, urlCheck.error || 'Invalid destination URL.');
      }

      const expiresAt = parseExpiryDate(parsed.expiresAt);
      const requestedAlias = parsed.customAlias?.trim() || '';
      let shortCode = '';
      let customAlias: string | null = null;

      if (requestedAlias) {
        const aliasCheck = validateAlias(requestedAlias);
        if (!aliasCheck.valid) {
          throw new HttpError(400, aliasCheck.error || 'Invalid custom alias.');
        }

        const existing = await Url.findOne({ shortCode: aliasCheck.normalized }).lean();
        if (existing) {
          throw new HttpError(409, 'That custom alias is already taken. Please try another.');
        }

        shortCode = aliasCheck.normalized;
        customAlias = aliasCheck.normalized;
      } else {
        for (let attempt = 0; attempt < 8; attempt += 1) {
          const candidate = generateShortCode(7);
          const exists = await Url.exists({ shortCode: candidate });
          if (!exists) {
            shortCode = candidate;
            break;
          }
        }
        if (!shortCode) {
          throw new HttpError(500, 'Could not generate a unique short code. Please try again.');
        }
      }

      const created = await Url.create({
        ownerId: new mongoose.Types.ObjectId(req.user!.userId),
        originalUrl: urlCheck.url,
        shortCode,
        customAlias,
        title: parsed.title || '',
        expiresAt,
        isActive: true,
        clickCount: 0,
      });

      res.status(201).json({
        url: serializeUrl(created.toObject(), req),
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/urls/:id - Get single URL owned by user
router.get('/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new HttpError(400, 'Invalid link ID.');
    }

    const doc = await Url.findOne({
      _id: id,
      ownerId: req.user!.userId,
    }).lean();

    if (!doc) {
      throw new HttpError(404, 'Link not found.');
    }

    res.json({ url: serializeUrl(doc, req) });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/urls/:id - Edit destination, title, alias, expiry, or active status
router.patch('/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new HttpError(400, 'Invalid link ID.');
    }

    const parsed = updateUrlSchema.parse(req.body);
    const existing = await Url.findOne({ _id: id, ownerId: req.user!.userId });
    if (!existing) {
      throw new HttpError(404, 'Link not found.');
    }

    if (parsed.originalUrl !== undefined) {
      const urlCheck = validateAndNormalizeUrl(parsed.originalUrl, req.get('host'));
      if (!urlCheck.valid || !urlCheck.url) {
        throw new HttpError(400, urlCheck.error || 'Invalid destination URL.');
      }
      existing.originalUrl = urlCheck.url;
    }

    if (parsed.title !== undefined) {
      existing.title = parsed.title;
    }

    if (parsed.customAlias !== undefined && parsed.customAlias !== null && parsed.customAlias !== '') {
      const aliasCheck = validateAlias(parsed.customAlias);
      if (!aliasCheck.valid) {
        throw new HttpError(400, aliasCheck.error || 'Invalid custom alias.');
      }
      if (aliasCheck.normalized !== existing.shortCode) {
        const collision = await Url.findOne({
          shortCode: aliasCheck.normalized,
          _id: { $ne: existing._id },
        }).lean();
        if (collision) {
          throw new HttpError(409, 'That custom alias is already taken. Please try another.');
        }
        existing.shortCode = aliasCheck.normalized;
        existing.customAlias = aliasCheck.normalized;
      }
    }

    if (parsed.expiresAt !== undefined) {
      if (parsed.expiresAt === null || parsed.expiresAt === '') {
        existing.expiresAt = null;
      } else {
        existing.expiresAt = parseExpiryDate(parsed.expiresAt);
      }
    }

    if (parsed.isActive !== undefined) {
      existing.isActive = parsed.isActive;
    }

    await existing.save();

    res.json({ url: serializeUrl(existing.toObject(), req) });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/urls/:id - Delete link and associated click events
router.delete('/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new HttpError(400, 'Invalid link ID.');
    }

    const deleted = await Url.findOneAndDelete({
      _id: id,
      ownerId: req.user!.userId,
    }).lean();

    if (!deleted) {
      throw new HttpError(404, 'Link not found.');
    }

    await ClickEvent.deleteMany({ urlId: deleted._id });

    res.json({ message: 'Link deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/urls/:id/qr - Generate QR code PNG for a shortened URL
router.get('/:id/qr', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new HttpError(400, 'Invalid link ID.');
    }

    const doc = await Url.findOne({
      _id: id,
      ownerId: req.user!.userId,
    }).lean();

    if (!doc) {
      throw new HttpError(404, 'Link not found.');
    }

    const shortUrl = `${getPublicBaseUrl(req)}/${doc.shortCode}`;
    const pngBuffer = await QRCode.toBuffer(shortUrl, {
      type: 'png',
      width: 512,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
    });

    const isDownload = req.query.download === '1' || req.query.download === 'true';
    const safeFilename = doc.shortCode.replace(/[^a-zA-Z0-9_-]/g, '');

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'private, max-age=300');
    if (isDownload) {
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="linklytics-qr-${safeFilename}.png"`
      );
    }
    res.send(pngBuffer);
  } catch (err) {
    next(err);
  }
});

// GET /api/urls/:id/analytics - Detailed analytics for one link
router.get('/:id/analytics', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new HttpError(400, 'Invalid link ID.');
    }

    const doc = await Url.findOne({
      _id: id,
      ownerId: req.user!.userId,
    }).lean();

    if (!doc) {
      throw new HttpError(404, 'Link not found.');
    }

    const range = typeof req.query.range === 'string' ? req.query.range : '30d';
    const daysMap: Record<string, number> = {
      '7d': 7,
      '30d': 30,
      '90d': 90,
      '1y': 365,
    };
    const days = daysMap[range] || 30;
    const sinceDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const urlObjectId = doc._id;

    const [
      dailyAgg,
      monthlyAgg,
      deviceAgg,
      browserAgg,
      referrerAgg,
      countryAgg,
      recentClicks,
    ] = await Promise.all([
      ClickEvent.aggregate([
        { $match: { urlId: urlObjectId, clickedAt: { $gte: sinceDate } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$clickedAt' } },
            clicks: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      ClickEvent.aggregate([
        { $match: { urlId: urlObjectId } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$clickedAt' } },
            clicks: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 12 },
      ]),
      ClickEvent.aggregate([
        { $match: { urlId: urlObjectId, clickedAt: { $gte: sinceDate } } },
        { $group: { _id: '$deviceType', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      ClickEvent.aggregate([
        { $match: { urlId: urlObjectId, clickedAt: { $gte: sinceDate } } },
        { $group: { _id: '$browser', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      ClickEvent.aggregate([
        { $match: { urlId: urlObjectId, clickedAt: { $gte: sinceDate } } },
        { $group: { _id: '$referrer', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      ClickEvent.aggregate([
        { $match: { urlId: urlObjectId, country: { $ne: null } } },
        { $group: { _id: '$country', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      ClickEvent.find({ urlId: urlObjectId })
        .sort({ clickedAt: -1 })
        .limit(20)
        .lean(),
    ]);

    const clicksInRange = dailyAgg.reduce((sum, item) => sum + item.clicks, 0);

    res.json({
      url: serializeUrl(doc, req),
      range,
      clicksInRange,
      dailyClicks: fillDailySeries(dailyAgg, days),
      monthlyClicks: fillMonthlySeries(monthlyAgg),
      devices: deviceAgg.map((d) => ({ name: d._id || 'Unknown', value: d.count })),
      browsers: browserAgg.map((b) => ({ name: b._id || 'Unknown', value: b.count })),
      referrers: referrerAgg.map((r) => ({ name: r._id || 'Direct', value: r.count })),
      countries: countryAgg.map((c) => ({ name: c._id, value: c.count })),
      recentClicks: recentClicks.map((click) => ({
        id: String(click._id),
        clickedAt: click.clickedAt,
        referrer: click.referrer,
        deviceType: click.deviceType,
        browser: click.browser,
        os: click.os,
        country: click.country,
      })),
    });
  } catch (err) {
    next(err);
  }
});

export function fillDailySeries(
  agg: Array<{ _id: string; clicks: number }>,
  days: number
): Array<{ date: string; clicks: number }> {
  const lookup = new Map<string, number>();
  for (const row of agg) {
    lookup.set(row._id, row.clicks);
  }
  const result: Array<{ date: string; clicks: number }> = [];
  const capDays = Math.min(days, 90);
  const now = new Date();
  for (let i = capDays - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    const key = d.toISOString().slice(0, 10);
    result.push({ date: key, clicks: lookup.get(key) || 0 });
  }
  return result;
}

export function fillMonthlySeries(
  agg: Array<{ _id: string; clicks: number }>
): Array<{ month: string; clicks: number }> {
  const lookup = new Map<string, number>();
  for (const row of agg) {
    lookup.set(row._id, row.clicks);
  }
  const result: Array<{ month: string; clicks: number }> = [];
  const now = new Date();
  for (let i = 11; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = d.toISOString().slice(0, 7);
    result.push({ month: key, clicks: lookup.get(key) || 0 });
  }
  return result;
}

export default router;
