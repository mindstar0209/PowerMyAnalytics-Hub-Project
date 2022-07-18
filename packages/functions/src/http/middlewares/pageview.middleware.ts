import {RequestHandler} from 'express';
import {Analytics} from '../../utils/ga/ga';
import {OrganizationDocument} from '../../../../shared/types/organization';

/**
 * Track virtual Pageviews
 */
export const pageViewMiddleware = (type: string, action: string, title: string): RequestHandler => {
  return async (req, res, next) => {
    const userId = req.uid || null;

    let organizationId = null;
    let latestClientId: string | null = null;
    if (req.organizationSnapshot) {
      const organization: OrganizationDocument = req.organizationSnapshot.data() as OrganizationDocument;
      organizationId = req.organizationSnapshot.ref.id;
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
