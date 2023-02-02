import * as express from 'express';
import * as functions from 'firebase-functions';
import {extend} from 'lodash';
import * as cors from 'cors';
import * as samlp from 'samlp';
import {authMiddleware} from '../middlewares/auth.middleware';
import {errorMiddleware} from '../middlewares/error.middleware';
import {idpOptions} from './config';
import {samlConfigMiddleware} from './middlewares';

const buildOptions = (req: express.Request, authOptions: any) => {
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
};

const app = express();

app.use(cors({origin: ['http://localhost:4200', 'https://hub.powermyanalytics.com', /\.powermyanalytics\.com/]}));
app.use(samlConfigMiddleware);

app.post('/samlp', async (req: express.Request, res, next) => {
  const authOptions = extend({}, req.idp.options);
  if (!req.body._authnRequest) {
    await new Promise<void>((resolve, reject) => {
      samlp.parseRequest(req, function (err, data) {
        if (err) {
          return reject(err);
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

app.use(errorMiddleware); // Handle errors

const applyMiddleware = (handler: (arg0: any, arg1: any) => any) => (req: any, res: any) => {
  console.log('SAML HTTP Request: ', req.method, req.originalUrl, req.body);
  req.method !== 'OPTIONS' ? authMiddleware(req, res, () => handler(req, res)) : handler(req, res);
};

export const samlHttp = functions.https.onRequest(applyMiddleware(app));
