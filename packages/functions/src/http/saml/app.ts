import * as express from 'express';
import * as path from 'path';
import * as cookieParser from 'cookie-parser';
import * as functions from 'firebase-functions';
import {extend} from 'lodash';
import * as cors from 'cors';

import * as samlp from 'samlp';
import {authMiddleware} from '../middlewares/auth.middleware';
import {errorMiddleware} from '../middlewares/error.middleware';
import {idpOptions} from './config';

const app = express();
app.use(errorMiddleware); // Handle errors
app.use(cors({origin: true}));
app.use(function (req: express.Request, res, next) {
  req.user = req.authId;
  req.idp = {options: idpOptions};
  req.participant = getParticipant(req);
  next();
});

const getParticipant = function (req: express.Request) {
  type User = {
    userName: string;
    nameIdFormat: string;
  } | null;
  const user: User = req?.user as User;

  return {
    serviceProviderId: req.idp.options.serviceProviderId,
    sessionIndex: 0,
    nameId: user?.userName,
    nameIdFormat: user?.nameIdFormat,
    serviceProviderLogoutURL: req.idp.options.sloUrl,
  };
};

app.post('/samlp', async (req: express.Request, res, next) => {
  const authOptions = extend({}, req.idp.options);
  if (!req.body._authnRequest) {
    await new Promise<void>(resolve => {
      samlp.parseRequest(req, function (err, data) {
        if (err) {
          return next(err);
        }
        if (data) {
          req.authnRequest = {
            relayState: req.query.RelayState || req.body.RelayState,
            id: data.id,
            issuer: data.issuer,
            destination: data.destination,
            acsUrl: data.assertionConsumerServiceURL,
            forceAuthn: data.forceAuthn === 'true',
          };
          console.log('Received AuthnRequest => \n', req.authnRequest);
        }
        resolve();
      });
    });
  }
  buildOptions(req, authOptions);
  samlp.auth(authOptions)(req, res, next);
});

// error handler
app.use(function (
  err: {message: any; status: any},
  req: {app: {get: (arg0: string) => string}},
  res: {locals: {message: any; error: any}; status: (arg0: any) => void; render: (arg0: string) => void},
  next: any
) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);

  next(err);
});

function buildOptions(req: express.Request, authOptions: any) {
  Object.keys(req.body).forEach(function (key) {
    if (key === '_authnRequest') {
      req.authnRequest = JSON.parse(req.body._authnRequest);
      // Apply AuthnRequest Params
      authOptions.inResponseTo = req.authnRequest.id;
      if (authOptions.allowRequestAcsUrl && req.authnRequest.acsUrl) {
        authOptions.acsUrl = req.authnRequest.acsUrl;
        authOptions.recipient = req.authnRequest.acsUrl;
        authOptions.destination = idpOptions.destination;
        authOptions.forceAuthn = req.authnRequest.forceAuthn;
      }
      if (req.authnRequest.relayState) {
        authOptions.RelayState = req.authnRequest.relayState;
      }
    }
  });

  if (!authOptions.encryptAssertion) {
    delete authOptions.encryptionCert;
    delete authOptions.encryptionPublicKey;
  }

  // Set Session Index
  authOptions.sessionIndex = 0;
}

const applyMiddleware = (handler: (arg0: any, arg1: any) => any) => (req: any, res: any) => {
  // req.method !== 'OPTIONS' ? authMiddlewareNoSnapshot(req, res, () => handler(req, res)) : handler(req, res);
  req.method !== 'OPTIONS' ? authMiddleware(req, res, () => handler(req, res)) : handler(req, res);
};

export const saml = functions.https.onRequest(applyMiddleware(app));
