import {ProviderAccountDocument} from '../account.document';
import {UserGrantAuth} from './user-grant.auth';
import {OAUTH_TYPES} from '../../../../../../shared/interfaces/oauth';
import {AuthDetails} from './client-credentials.auth';
import * as express from 'express';
import {TempService} from '../../../../../../functions/src/services/temp.service';
import * as core from 'express-serve-static-core';

export abstract class TwoStepAuth<T extends ProviderAccountDocument = ProviderAccountDocument> extends UserGrantAuth<T> {
  oAuthType = OAUTH_TYPES.TWO_STEP;

  authDetails = new AuthDetails(this.type);

  async authorizeURL(organizationId: string, req: express.Request, res: express.Response): Promise<string> {
    const url = await super.authorizeURL(organizationId, req, res);

    // Save the additional request query parameters for this state.
    const state = new URL(url).searchParams.get('state');
    if (!state) {
      throw new Error('State not found');
    }
    await TempService.set(state, req.query);

    return url;
  }

  exportEndpoints(app: core.Express) {
    this.authDetails.exportEndpoints(app);
    super.exportEndpoints(app);
  }
}
