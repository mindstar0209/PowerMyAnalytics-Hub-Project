import {ForbiddenError} from '../../utils/errors/errors';
import * as express from 'express';
import {pageViewMiddleware} from '../middlewares/pageview.middleware';
import {errorMiddleware} from '../middlewares/error.middleware';
import * as cors from 'cors';
import {UsersService} from '../../services/users.service';
import * as functions from 'firebase-functions';

export class DataStudioAuth {
  async tokenRequest(req: express.Request, res: express.Response) {
    if (!req.body.code) {
      throw new ForbiddenError('Did not attach user code to request');
    }

    const users = await UsersService.getByIds([req.body.code]);
    const user = users[0];
    if (!user.exists) {
      throw new ForbiddenError('User code attached does not exist');
    }

    res.json({
      token_type: 'bearer',
      access_token: user.get('apiToken'),
      expires_in: 10 * 365 * 24 * 60 * 60 * 1000,
    });
  }

  exportToken() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(pageViewMiddleware('3rd-party', 'supply-token', 'Supply 3rd Party Token')); // Track Page View
    app.post('/', this.tokenRequest.bind(this));
    app.use(errorMiddleware); // Handle errors

    return functions.https.onRequest(app);
  }

  exports() {
    return {
      token: this.exportToken(),
    };
  }
}

export const thirdPartyHTTP = new DataStudioAuth().exports();
