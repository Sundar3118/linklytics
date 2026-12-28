import { Router, type Request, type Response, type NextFunction } from 'express';
import { Url } from '../models/Url.ts';
import { ClickEvent } from '../models/ClickEvent.ts';
import { isDatabaseConnected } from '../config/db.ts';
import { redirectLimiter } from '../middleware/rateLimit.ts';
import { SHORT_CODE_REGEX, isReservedCode } from '../utils/url.ts';
import { parseClickMetadata } from '../utils/userAgent.ts';

const router = Router();

function isSafeRedirectTarget(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function handleShortRedirect(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const code = String(req.params.code || '').trim();

  if (!SHORT_CODE_REGEX.test(code) || isReservedCode(code)) {
    next();
    return;
  }

  if (!isDatabaseConnected()) {
    res.redirect(302, `/link-error?reason=unavailable&code=${encodeURIComponent(code)}`);
    return;
  }

  try {
    const link = await Url.findOne({ shortCode: code });

    if (!link) {
      res.redirect(302, `/link-error?reason=not_found&code=${encodeURIComponent(code)}`);
      return;
    }

    if (link.expiresAt && link.expiresAt.getTime() <= Date.now()) {
      if (link.isActive) {
        await Url.updateOne({ _id: link._id }, { $set: { isActive: false } });
      }
      res.redirect(302, `/link-error?reason=expired&code=${encodeURIComponent(code)}`);
      return;
    }

    if (!link.isActive) {
      res.redirect(302, `/link-error?reason=inactive&code=${encodeURIComponent(code)}`);
      return;
    }

    if (!isSafeRedirectTarget(link.originalUrl)) {
      res.redirect(302, `/link-error?reason=invalid&code=${encodeURIComponent(code)}`);
      return;
    }

    const meta = parseClickMetadata(req);

    // Reliably persist click count and click event before redirecting.
    await Promise.all([
      Url.updateOne({ _id: link._id }, { $inc: { clickCount: 1 } }),
      ClickEvent.create({
        urlId: link._id,
        ownerId: link.ownerId,
        clickedAt: new Date(),
        referrer: meta.referrer,
        deviceType: meta.deviceType,
        browser: meta.browser,
        os: meta.os,
        country: meta.country,
      }),
    ]);

    res.setHeader('Cache-Control', 'no-store');
    res.redirect(302, link.originalUrl);
  } catch (err) {
    next(err);
  }
}

router.get('/:code', redirectLimiter, handleShortRedirect);

export default router;
