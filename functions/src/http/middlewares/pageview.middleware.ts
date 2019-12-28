import {RequestHandler} from 'express';
import {Analytics} from '../../utils/ga/ga';

/**
 * Track virtual Pageviews
 */
export const pageViewMiddleware = (path: string, title: string): RequestHandler => {
  return async (req, res, next) => {
    const userId = req.uid || null;
    const organizationId = req.organizationSnapshot ? req.organizationSnapshot.ref.id : null;

    await Analytics.pageView(userId, organizationId, {path, title});

    next();
  }
};
