// import * as createError from 'http-errors';
import * as express from 'express';
import * as path from 'path';
import * as cookieParser from 'cookie-parser';
import * as functions from 'firebase-functions';
import {extend} from 'lodash';
import * as cors from 'cors';

// import * as logger from 'morgan';
// import * as extend from 'extend';
import * as samlp from 'samlp';
// import * as fs from 'fs';
import {authMiddleware} from '../middlewares/auth.middleware';

// import indexRouter from './routes/index';
// import usersRouter from './routes/users';
import SimpleProfileMapper from './simpleProfileMapper';
// import { Request, ParamsDictionary } from 'express-serve-static-core';
// import { ParsedQs } from 'qs';
import {Request} from 'express-serve-static-core';
import {ParsedQs} from 'qs';
// import * as functions from 'firebase-functions';
// import * as express from 'express';
// import * as cors from 'cors';

import {errorMiddleware} from '../middlewares/error.middleware';
// import {ProvidersController} from '../providers/providers.controller'

// const app = express();

// // Automatically allow cross-origin requests
// app.use(cors({origin: true}));

// // build multiple CRUD interfaces:
// const xxx = {x: 4};
// app.get('/', (req: express.Request, res: express.Response) => {
//   res.json(xxx);
// });
// app.use(errorMiddleware); // Handle errors

// // Expose Express API as a single Cloud Function:
// export const providersHttp = functions.https.onRequest(app);

const app = express();
app.use(errorMiddleware); // Handle errors

// app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
// app.use(cors()); // Allow cross-origin requests
app.use(cors({origin: true}));
// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'jade');

// app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({extended: false}));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// app.use('/', indexRouter);
// app.use('/users', usersRouter);

const metadata = [
  {
    id: 'firstName',
    optional: false,
    displayName: 'First Name',
    description: 'The given name of the user',
    multiValue: false,
  },
  {
    id: 'lastName',
    optional: false,
    displayName: 'Last Name',
    description: 'The surname of the user',
    multiValue: false,
  },
  {
    id: 'displayName',
    optional: true,
    displayName: 'Display Name',
    description: 'The display name of the user',
    multiValue: false,
  },
  {
    id: 'email',
    optional: false,
    displayName: 'E-Mail Address',
    description: 'The e-mail address of the user',
    multiValue: false,
  },
  {
    id: 'mobilePhone',
    optional: true,
    displayName: 'Mobile Phone',
    description: 'The mobile phone of the user',
    multiValue: false,
  },
  {
    id: 'groups',
    optional: true,
    displayName: 'Groups',
    description: 'Group memberships of the user',
    multiValue: true,
  },
  {
    id: 'userType',
    optional: true,
    displayName: 'User Type',
    description: 'The type of user',
    options: ['Admin', 'Editor', 'Commenter'],
  },
];

const profile = {
  userName: 'tal.king@example.com',
  nameIdFormat: 'urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress',
  firstName: 'Tal1',
  lastName: 'King',
  displayName: 'Tal2 King',
  email: 'tal3.king4@example.com',
  mobilePhone: '+1-415-555-5141',
  groups: 'Simple IdP Users, West Coast Users, Cloud Users',
};
function getHashCode(str: string) {
  var hash = 0;
  if (str.length == 0) return hash;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return hash;
}

const idpOptions = {
  issuer: 'urn:example:idp',
  cert: `-----BEGIN CERTIFICATE-----
MIIDVjCCAj4CCQCo9txeMSHHoDANBgkqhkiG9w0BAQsFADBtMQswCQYDVQQGEwJV
UzETMBEGA1UECAwKQ2FsaWZvcm5pYTEWMBQGA1UEBwwNU2FuIEZyYW5jaXNjbzEQ
MA4GA1UECgwHSmFua3lDbzEfMB0GA1UEAwwWVGVzdCBJZGVudGl0eSBQcm92aWRl
cjAeFw0yMzAxMDkxNjQ5MTJaFw00MzAxMDQxNjQ5MTJaMG0xCzAJBgNVBAYTAlVT
MRMwEQYDVQQIDApDYWxpZm9ybmlhMRYwFAYDVQQHDA1TYW4gRnJhbmNpc2NvMRAw
DgYDVQQKDAdKYW5reUNvMR8wHQYDVQQDDBZUZXN0IElkZW50aXR5IFByb3ZpZGVy
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAumPM7+DVfYs76/R6GR+P
oadA1QafBQqu+N5YOmZU9xZ47i8ZYUAIXdhR0p/eQQyhqnUPJZGAbEgaGjipwNMO
QKeMP0fmlsJm+KdWKjSBzrAVJuEjM/pcKYRVHALCqK0pD9i+sEgLzPIzW/anLxqO
LvxIkXWSIjSB0/UbxqHKY+vsoryRgFl5zroQcmlU0hmBn4gfXCE2L8YKMNxCIHlv
gWZaJv4XkrtGfhPau9cGpdIxK7JLuVRE2MjzxfIhnEoOx0De0AQtWp8efZLgZV0Q
MIRkgMezOQfdVjbTcHM/kqhsaRFdKh11a0LcslHK+H+phau9QlDoYwP6a65P1BiM
WwIDAQABMA0GCSqGSIb3DQEBCwUAA4IBAQAgmFHSfPKTxwNwbzUstQZQ/pOpqF/D
ZnufJDz/jKnFkakxFQ4YQBirtdaSYVmmgW4BaPh0TvxjAqF21pNcc26GOAOP+ljE
1NiYKFrozWY5xlREiDJObl0gsjFipvW55HWua3rDgO1chsW+eT7BMs7EDYyz9JWd
V3hDFiRxH5/tyOPITHvDplyyhBnY3PysNUmala7gMbVOXfJj2twDZd+WHcuDrhet
KLYv32p+YswSmOS/u4XcIbumW6rsyeRr7HG/N7ALAESoHpyc1Z2DJzTpNj7aSrC3
Lg1+qQkG6wrgzVyeuBwDXpjbmSoP1UIqPfjJthROblxnqvOxyPjxgKIq
-----END CERTIFICATE-----
`,
  key: `-----BEGIN PRIVATE KEY-----
MIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC6Y8zv4NV9izvr
9HoZH4+hp0DVBp8FCq743lg6ZlT3FnjuLxlhQAhd2FHSn95BDKGqdQ8lkYBsSBoa
OKnA0w5Ap4w/R+aWwmb4p1YqNIHOsBUm4SMz+lwphFUcAsKorSkP2L6wSAvM8jNb
9qcvGo4u/EiRdZIiNIHT9RvGocpj6+yivJGAWXnOuhByaVTSGYGfiB9cITYvxgow
3EIgeW+BZlom/heSu0Z+E9q71wal0jErsku5VETYyPPF8iGcSg7HQN7QBC1anx59
kuBlXRAwhGSAx7M5B91WNtNwcz+SqGxpEV0qHXVrQtyyUcr4f6mFq71CUOhjA/pr
rk/UGIxbAgMBAAECggEAPo64fdpMTTKqDeuj/0KkhnEIRXdPb/XB/C1EF3W5FqUo
OWj9b7J6HGU6MSMPCW4f5IIdb1KCc9VPTXWvI9Syd+jEHYkYT4k33kTrmoa8+o4G
y2HM2ukwfY64sgoLI2na2kK43ZmQvFyd+EO0oQ6cohBymr+HKIvO90DQ7b3nm9lD
YZdr8XoWWntspjqM3BTcOk5teYhHUAGzpHZNiLdtWorrwdUEeTMMQ2LKL7X1fRs+
cSACE+FdhlRH0G/LmFsBwfVeTFLD9jUcILSzVKWEVMaTmGp/a8jq6nunEhLI/isX
7PJH5K5q0xslAUZyUKqqg/01xT9Wnk24IxD0s/++4QKBgQD4Q97FnGvd/batW7lM
a3dURj9Q7krMmKgLPAwCBKFtkTgz9/DU+o48PZOL8ACViVaOXT7CxnH2m7DBxl37
V1vAvKwmxjrt8nepjWFW+kUVkgrWyrmuve1qSZ2zFRciY77h+nkw/L3mg+SAhTnf
ynRjy4djCiulYhAHGp8nGQp9PQKBgQDAMmvcc/0o3kKp+JOZVtTq1ToBOEe3AZL9
cP8nTpOMmXJ2qrCjNu4s3BhtfiMx/rn6Fzut9d60Yao1wsipdNnjv1wnJIrQyI4I
0aT9dinkD21mDxaJ7KT2YoG8/aAMClHj6H5TS2uTK0SRYeRXeX8bqHRnmSao8AzI
JupKhIj5dwKBgDHps0gXgrhG4gtIfaCXmo4e8Wvb/L3VkzNvBxsAw1O79oi8OHcZ
SK9j0d44imWGDxjgNlYCf7cM5iSPNSXrEk9Vn2bMQ9zC+rvj6MYL2wfTLMqyR1KS
bMEJu+LdQqFvXFkiemsW5TcLHU2Ze2E62tuVd8q5qLy/UmmbOJQrvKghAoGBAKRc
OitbsZp6gA30+tw+CnUMhb83TvTszrQYJsuJgdrR+rYKgGYDeqk4S1ePcC+4A3kg
1zOMOLiPcMzq10k7GX6PThJXSLMFX5mhFvR+UZKrssV9j6vBiMz/Lq3dQzootSEu
2KEItWU0sj2Vtn0r9IxFgc56hTohlvyvctro/m4/AoGBAJUNfqFOM6Ips2KhKC5R
vrQg3hn5JR4XrcmD4omB4F50W70YJYWCb7VmaqfIsBwTsqnSbfSja/eWe2gaMLN9
KtcuUjU2bZkq94Xi9Ds4P2wg/KC7+w/mOsldkzo6WfKk7AfkeppHrncPJHkZPNGs
ZI5oMdT9iNjMNnj/eVyRQq8N
-----END PRIVATE KEY-----
`,
  signResponse: true,
  authnContextClassRef: 'urn:oasis:names:tc:SAML:2.0:ac:classes:PasswordProtectedTransport',
  includeAttributeNameFormat: true,
  getPostURL: function (
    wtrealm: string,
    wreply: string,
    req: express.Request,
    callback: (error: Error | null, postURL: string) => void
  ) {
    return callback(null, 'https://accounts.zohoportal.eu/accounts/csamlresponse/30006987189');
  },
  destination2: 'https://accounts.zohoportal.eu/accounts/csamlrequest/30006987189',
  audience: 'https://accounts.zohoportal.eu/accounts/csamlrequest/30006987189',
  destination: 'https://accounts.zohoportal.eu/accounts/csamlresponse/30006987189',
  recipient: 'https://accounts.zohoportal.eu/accounts/csamlresponse/30006987189',
  getUserFromRequest: function (req: express.Request) {
    return {
      id: 'tal7.king8@example.com',
      userName: 'tal9.kong10@example.com',
      nameIdFormat: 'urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress',
      name: {
        givenName: 'sdfsd',
        familyName: 'dfsfsdf',
      },
      firstName: 'Tal11',
      lastName: 'TheKing12',
      displayName: 'Tal13 TheKing14',
      emails: ['tal15.theking16@example.com'],
      mobilePhone: '+1-415-555-5141',
      groups: 'Simple IdP Users, West Coast Users, Cloud Users',
      userType: 'Admin',
    };
  },
  getUserFullName: function (user: any) {
    return user.firstName + ' ' + user.lastName;
  },
  getUserEmail: function (user: any) {
    return user.email;
  },
  getUserGroups: function (user: any) {
    return user.groups.split(',');
  },
  transformAssertion: function (assertionDom: any) {},
  profileMapper: SimpleProfileMapper.fromMetadata(metadata),
  RelayState: 'aHR0cHM6Ly9wb3dlcm15YW5hbHl0aWNzMy56b2hvZGVzay5ldS9wb3J0YWwv',

  // RelayState: 'aHR0cHM6Ly9wb3dlcm15YW5hbHl0aWNzMi56b2hvZGVzay5jb20vcG9ydGFsLw==',
  responseHandler: function (
    response: {toString: (arg0: string) => any},
    opts: {postUrl: any; RelayState: any},
    req: express.Request,
    res: express.Response,
    next: any
  ) {
    const AcsUrl = opts.postUrl;
    const SAMLResponse = response.toString('base64');
    const RelayState = opts.RelayState;
    const reply = {
      AcsUrl,
      SAMLResponse,
      RelayState,
    };
    //     const r = `
    //     <html>
    // <head>
    //   <title>Keep Calm and Single Sign-On!</title>
    // </head>
    // <body>
    //   <form method="post" name="hiddenform" action="${AcsUrl}">
    //       <input type="text"
    //              name="SAMLResponse"
    //              value="${SAMLResponse}">
    //       <input type="text" name="RelayState" value="${RelayState}">
    //           <p>JavaScript is disabled. Click Submit to continue.</p>
    //           <input type="submit" value="Submit">
    //   </form>
    // </body>
    // </html>

    //     `;

    res.json(reply);
  },

  responseHandler2: function (
    response: {toString: (arg0: string) => any},
    opts: {postUrl: any; RelayState: any},
    req: any,
    res: {send: (arg0: string) => void},
    next: any
  ) {
    const AcsUrl = opts.postUrl;
    const SAMLResponse = response.toString('base64');
    const RelayState = opts.RelayState;
    const r = `
    <html>
<head>
  <title>Keep Calm and Single Sign-On!</title>
</head>
<body>
  <form method="post" name="hiddenform" action="${AcsUrl}">
      <input type="text"
             name="SAMLResponse"
             value="${SAMLResponse}">
      <input type="text" name="RelayState" value="${RelayState}">
          <p>JavaScript is disabled. Click Submit to continue.</p>
          <input type="submit" value="Submit">
  </form>
</body>
</html>

    `;

    res.send(r);
  },
};
const getParticipant = function (req: express.Request) {
  type User = {
    userName: string;
    nameIdFormat: string;
  } | null;
  const user: User = req?.user as User;

  return {
    serviceProviderId: req.idp.options.serviceProviderId,
    sessionIndex: getSessionIndex(req),
    nameId: user?.userName,
    nameIdFormat: user?.nameIdFormat,
    serviceProviderLogoutURL: req.idp.options.sloUrl,
  };
};

app.use(function (req: express.Request, res, next) {
  req.user = profile;
  req.metadata = metadata;
  req.idp = {options: idpOptions};
  req.participant = getParticipant(req);
  next();
});

const getSessionIndex = function (req: Request<{}, any, any, ParsedQs, Record<string, any>>) {
  if (req && req.session) {
    return Math.abs(getHashCode(req.session.id)).toString();
  }
  return 0;
};

app.post('/samlp', async (req: express.Request, res, next) => {
  // req.body._authnRequest = JSON.parse(req.body._authnRequest);
  // req.user = {}; // TODO make sure

  const authOptions = extend({}, req.idp.options);
  if (!req.body._authnRequest) {
    await new Promise<void>((resolve, reject) => {
      samlp.parseRequest(req, function (err, data) {
        if (err) {
          return res.render('error', {
            message: 'SAML AuthnRequest Parse Error: ' + err.message,
            error: err,
          });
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
  Object.keys(req.body).forEach(function (key) {
    if (key === '_authnRequest') {
      //buffer = new Buffer(req.body[key], "base64");
      req.authnRequest = JSON.parse(req.body._authnRequest);
      req.authnRequest.sessionIndex = '1231231';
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
    } else {
      //req.user[key] = req.body[key];
    }
  });

  if (!authOptions.encryptAssertion) {
    delete authOptions.encryptionCert;
    delete authOptions.encryptionPublicKey;
  }

  // Set Session Index
  authOptions.sessionIndex = getSessionIndex(req) || '1234';

  samlp.auth(authOptions)(req, res, next);
});
// catch 404 and forward to error handler
//   app.use(function (req, res, next) {
//     next(createError(404));
//   });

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
  res.render('error');
});

const applyMiddleware = (handler: (arg0: any, arg1: any) => any) => (req: any, res: any) => {
  req.method !== 'OPTIONS' ? authMiddleware(req, res, () => handler(req, res)) : handler(req, res);
  //   return authMiddleware(req, res, () => {
  //     return handler(req, res);
  //   });
};
// export const samlRequest =

// const xxx = {x: 4};
app.get('/', (req: express.Request, res: express.Response) => {
  res.json({
    x: `user: ${JSON.stringify(req.authId)}<html><body><form action="http-samlRequest/samlp" method="post">
  <input type="text" value=${req.query.SAMLRequest}/>
  <input type="text" value=${req.query.RelayState}/>
  <input type="submit"/></body></html>`,
  });
});

export const providersHttp = functions.https.onRequest(applyMiddleware(app));
//   export const samlRequest3 = functions.https.onRequest(applyMiddleware(samlRequestInt));
// export const samlRequest2 = samlRequestInt;
export const samlRequest4 = functions.https.onRequest(applyMiddleware(app));
// export const samlRequest = functions.https.onRequest((req, res) => {

export const providersHttp2 = functions.https.onRequest((req, res) => {
  // set headers
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Access-Control-Allow-Credentials', 'true');

  res.send('Hello World!');
});
// export default app;
// export const providersHttp = functions.https.onRequest(app);
