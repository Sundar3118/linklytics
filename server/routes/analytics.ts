import { Router, type Response, type NextFunction } from 'express';
import mongoose from 'mongoose';
import { Url } from '../models/Url.ts';
import { ClickEvent } from '../models/ClickEvent.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { requireDatabase } from '../middleware/dbGuard.ts';
import { computeLinkStatus, getPublicBaseUrl } from '../utils/url.ts';
import { fillDailySeries, fillMonthlySeries } from './urls.ts';

const router = Router();

router.use(requireAuth, requireDatabase);

// GET /api/analytics/overview?range=30d
router.get('/overview', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const ownerId = new mongoose.Types.ObjectId(req.user!.userId);
    const range = typeof req.query.range === 'string' ? req.query.range : '30d';
    const daysMap: Record<string, number> = {
      '7d': 7,
      '30d': 30,
      '90d': 90,
      '1y': 365,
    };
    const days = daysMap[range] || 30;
    const sinceDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const now = new Date();
    const baseUrl = getPublicBaseUrl(req);

    const [
      totalLinks,
      activeLinks,
      expiredLinks,
      inactiveLinks,
      clickTotals,
      popularDocs,
      dailyAgg,
      monthlyAgg,
      deviceAgg,
      browserAgg,
      referrerAgg,
      countryAgg,
      recentClicks,
    ] = await Promise.all([
      Url.countDocuments({ ownerId }),
      Url.countDocuments({
        ownerId,
        isActive: true,
        $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
      }),
      Url.countDocuments({
        ownerId,
        expiresAt: { $ne: null, $lte: now },
      }),
      Url.countDocuments({
        ownerId,
        isActive: false,
        $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
      }),
      Url.aggregate([
        { $match: { ownerId } },
        { $group: { _id: null, totalClicks: { $sum: '$clickCount' } } },
      ]),
      Url.find({ ownerId }).sort({ clickCount: -1, createdAt: -1 }).limit(6).lean(),
      ClickEvent.aggregate([
        { $match: { ownerId, clickedAt: { $gte: sinceDate } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$clickedAt' } },
            clicks: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      ClickEvent.aggregate([
        { $match: { ownerId } },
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
        { $match: { ownerId, clickedAt: { $gte: sinceDate } } },
        { $group: { _id: '$deviceType', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      ClickEvent.aggregate([
        { $match: { ownerId, clickedAt: { $gte: sinceDate } } },
        { $group: { _id: '$browser', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      ClickEvent.aggregate([
        { $match: { ownerId, clickedAt: { $gte: sinceDate } } },
        { $group: { _id: '$referrer', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      ClickEvent.aggregate([
        { $match: { ownerId, country: { $ne: null } } },
        { $group: { _id: '$country', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      ClickEvent.find({ ownerId })
        .sort({ clickedAt: -1 })
        .limit(12)
        .populate<{ urlId: { _id: mongoose.Types.ObjectId; shortCode: string; title: string; originalUrl: string } | null }>({
          path: 'urlId',
          select: 'shortCode title originalUrl',
        })
        .lean(),
    ]);

    const totalClicks = clickTotals[0]?.totalClicks || 0;
    const clicksInRange = dailyAgg.reduce((sum, item) => sum + item.clicks, 0);

    res.json({
      range,
      summary: {
        totalLinks,
        totalClicks,
        activeLinks,
        expiredLinks,
        inactiveLinks,
        clicksInRange,
      },
      popularLinks: popularDocs.map((doc) => ({
        id: String(doc._id),
        title: doc.title || '',
        originalUrl: doc.originalUrl,
        shortCode: doc.shortCode,
        shortUrl: `${baseUrl}/${doc.shortCode}`,
        clickCount: doc.clickCount,
        isActive: doc.isActive,
        status: computeLinkStatus(doc),
        expiresAt: doc.expiresAt,
        createdAt: doc.createdAt,
      })),
      dailyClicks: fillDailySeries(dailyAgg, days),
      monthlyClicks: fillMonthlySeries(monthlyAgg),
      devices: deviceAgg.map((d) => ({ name: d._id || 'Unknown', value: d.count })),
      browsers: browserAgg.map((b) => ({ name: b._id || 'Unknown', value: b.count })),
      referrers: referrerAgg.map((r) => ({ name: r._id || 'Direct', value: r.count })),
      countries: countryAgg.map((c) => ({ name: c._id, value: c.count })),
      recentActivity: recentClicks
        .filter((ev) => ev.urlId !== null)
        .map((ev) => ({
          id: String(ev._id),
          urlId: String(ev.urlId!._id),
          shortCode: ev.urlId!.shortCode,
          title: ev.urlId!.title || ev.urlId!.shortCode,
          clickedAt: ev.clickedAt,
          referrer: ev.referrer,
          deviceType: ev.deviceType,
          browser: ev.browser,
          country: ev.country,
        })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
