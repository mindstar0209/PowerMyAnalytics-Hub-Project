import {RequestHandler} from 'express';
import {Analytics} from '../../utils/ga/ga';

/**
 * Track virtual Pageviews
 */
export const pageViewMiddleware = (type: string, action: string, title: string ): RequestHandler => {
  return async (req, res, next) => {
    const userId = req.uid || null;
    const organizationId = req.organizationSnapshot ? req.organizationSnapshot.ref.id : null;

    // No need to wait for this
    const source = req.query.source? req.query.source: 'api';

    const path = /vp/ + source + '/' + type + '/' + action;
    const extraParams = {cd7: source};

    Analytics.pageView(userId, organizationId, {path, title}, extraParams).then().catch();

    next();
  }
};
