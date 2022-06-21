import {RequestHandler} from 'express';
import {Analytics} from '@pma-functions/shared/src/ga/ga';

/**
 * Track virtual Pageviews
 */
export const pageViewMiddleware = (type: string, action: string, title: string): RequestHandler => {
  return async (req, res, next) => {
    const userId = res.locals.uid || null;

    let organizationId = null;
    let latestClientId: string | null = null;
    if (res.locals.organizationSnapshot) {
      const organization = res.locals.organizationSnapshot.data();
      organizationId = res.locals.organizationSnapshot.ref.id;
      latestClientId =
        organization.trackers && organization.trackers.ga ? organization.trackers.ga.latestClientId || null : null;
    }

    const source = req.query.source ? req.query.source : 'api';
    const path = '/vp/' + source + '/' + action;
    const extraParams = {cd7: type};

    // No need to wait for this
    void Analytics.pageView(latestClientId, userId, organizationId, {path, title}, extraParams).then().catch();

    next();
  };
};
