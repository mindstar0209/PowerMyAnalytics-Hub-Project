import * as cors from 'cors';
import * as express from 'express';

import * as functions from 'firebase-functions';
import {authMiddleware} from '../middlewares/auth.middleware';
import {parseRequest, auth} from 'samlp';
import SimpleProfileMapper from './simpleProfileMapper';
import {DOMParser} from '@xmldom/xmldom';
import pako = require('pako');
import {extend} from 'lodash';
// import {Request} from 'express';
// import {ParamsDictionary} from 'express-serve-static-core';
// import {ParsedQs} from 'qs';
// import xmlFormat from 'xml-formatter';
/**
 * Globals
 */

// solve this:
//Could not find a declaration file for module './simpleProfileMapper'. '/Users/tal/project2/pma/pma/packages/functions/src/http/saml/simpleProfileMapper.js' implicitly has an 'any' type.ts(7016)

declare global {
  //declare the entries in SimpleProfileMapper
  namespace SimpleProfileMapper {
    interface Profile {
      email: string;
      firstName: string;
      lastName: string;
      nameID: string;
      nameIDFormat: string;
      sessionIndex: string;
    }
  }

  namespace Express {
    interface Request {
      authnRequest: any; //or can be anythin
      metadata: any;
      idp: any;
      participant: any;
      session: any;
      //user: User | undefined;
    }
  }
}
const app = express();

app.use(cors({origin: true, credentials: true})); // Automatically allow cross-origin requests
app.use(authMiddleware); // Add authorization
// app.use(organizationMiddleware); // Add organization
// app.use(accountMiddleware); // Add account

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
const getSessionIndex = function (req: express.Request) {
  if (req && req.session) {
    return Math.abs(getHashCode(req.session.id)).toString();
  }
  return null;
};

function prettyPrintXml(xml: any, indent: number) {
  // This works well, because we format the xml before applying the replacements
  // const prettyXml = xmlFormat(xml, {indentation: '  '})
  //   // Matches `<{prefix}:{name} .*?>`
  //   .replace(/<(\/)?((?:[\w]+)(?::))?([\w]+)(.*?)>/g, chalk`<{green $1$2{bold $3}}$4>`)
  //   // Matches ` {attribute}="{value}"
  //   .replace(/ ([\w:]+)="(.+?)"/g, chalk` {white $1}={cyan "$2"}`);
  // if (indent) {
  //   return prettyXml.replace(/(^|\n)/g, `$1${' '.repeat(indent)}`);
  // }
  // return prettyXml;
}

function dedent(str: string) {
  // Reduce the indentation of all lines by the indentation of the first line
  const match = str.match(/^\n?( +)/);
  if (!match) {
    return str;
  }
  const indentRe = new RegExp(`\n${match[1]}`, 'g');
  return str.replace(indentRe, '\n').replace(/^\n/, '');
}

const IDP_PATHS = {
  SSO: '/http-samlRequest',
  SLO: '/saml/slo',
  METADATA: '/metadata',
  SIGN_IN: '/signin',
  SIGN_OUT: '/signout',
  SETTINGS: '/settings',
};
// const CERT_OPTIONS = ['cert', 'key', 'encryptionCert', 'encryptionPublicKey', 'httpsPrivateKey', 'httpsCert'];
// const WILDCARD_ADDRESSES = ['0.0.0.0', '::'];
const UNDEFINED_VALUE = 'None';
// const CRYPT_TYPES = {
//   certificate: /-----BEGIN CERTIFICATE-----[^-]*-----END CERTIFICATE-----/,
//   'RSA private key': /-----BEGIN RSA PRIVATE KEY-----\n[^-]*\n-----END RSA PRIVATE KEY-----/,
//   'public key': /-----BEGIN PUBLIC KEY-----\n[^-]*\n-----END PUBLIC KEY-----/,
// };
// const KEY_CERT_HELP_TEXT = dedent(chalk`
//   To generate a key/cert pair for the IdP, run the following command:

//   {gray openssl req -x509 -new -newkey rsa:2048 -nodes \
//     -subj '/C=US/ST=California/L=San Francisco/O=JankyCo/CN=Test Identity Provider' \
//     -keyout idp-private-key.pem \
//     -out idp-public-cert.pem -days 7300}`);

// function matchesCertType(value, type) {
//   return CRYPT_TYPES[type] && CRYPT_TYPES[type].test(value);
// }

const idpOptJSON = `{"issuer":"urn:example:idp","serviceProviderId":"https://accounts.zohoportal.com/accounts/csamlrequest/10051796326","cert":{"type":"Buffer","data":[45,45,45,45,45,66,69,71,73,78,32,67,69,82,84,73,70,73,67,65,84,69,45,45,45,45,45,10,77,73,73,68,86,106,67,67,65,106,52,67,67,81,67,111,57,116,120,101,77,83,72,72,111,68,65,78,66,103,107,113,104,107,105,71,57,119,48,66,65,81,115,70,65,68,66,116,77,81,115,119,67,81,89,68,86,81,81,71,69,119,74,86,10,85,122,69,84,77,66,69,71,65,49,85,69,67,65,119,75,81,50,70,115,97,87,90,118,99,109,53,112,89,84,69,87,77,66,81,71,65,49,85,69,66,119,119,78,85,50,70,117,73,69,90,121,89,87,53,106,97,88,78,106,98,122,69,81,10,77,65,52,71,65,49,85,69,67,103,119,72,83,109,70,117,97,51,108,68,98,122,69,102,77,66,48,71,65,49,85,69,65,119,119,87,86,71,86,122,100,67,66,74,90,71,86,117,100,71,108,48,101,83,66,81,99,109,57,50,97,87,82,108,10,99,106,65,101,70,119,48,121,77,122,65,120,77,68,107,120,78,106,81,53,77,84,74,97,70,119,48,48,77,122,65,120,77,68,81,120,78,106,81,53,77,84,74,97,77,71,48,120,67,122,65,74,66,103,78,86,66,65,89,84,65,108,86,84,10,77,82,77,119,69,81,89,68,86,81,81,73,68,65,112,68,89,87,120,112,90,109,57,121,98,109,108,104,77,82,89,119,70,65,89,68,86,81,81,72,68,65,49,84,89,87,52,103,82,110,74,104,98,109,78,112,99,50,78,118,77,82,65,119,10,68,103,89,68,86,81,81,75,68,65,100,75,89,87,53,114,101,85,78,118,77,82,56,119,72,81,89,68,86,81,81,68,68,66,90,85,90,88,78,48,73,69,108,107,90,87,53,48,97,88,82,53,73,70,66,121,98,51,90,112,90,71,86,121,10,77,73,73,66,73,106,65,78,66,103,107,113,104,107,105,71,57,119,48,66,65,81,69,70,65,65,79,67,65,81,56,65,77,73,73,66,67,103,75,67,65,81,69,65,117,109,80,77,55,43,68,86,102,89,115,55,54,47,82,54,71,82,43,80,10,111,97,100,65,49,81,97,102,66,81,113,117,43,78,53,89,79,109,90,85,57,120,90,52,55,105,56,90,89,85,65,73,88,100,104,82,48,112,47,101,81,81,121,104,113,110,85,80,74,90,71,65,98,69,103,97,71,106,105,112,119,78,77,79,10,81,75,101,77,80,48,102,109,108,115,74,109,43,75,100,87,75,106,83,66,122,114,65,86,74,117,69,106,77,47,112,99,75,89,82,86,72,65,76,67,113,75,48,112,68,57,105,43,115,69,103,76,122,80,73,122,87,47,97,110,76,120,113,79,10,76,118,120,73,107,88,87,83,73,106,83,66,48,47,85,98,120,113,72,75,89,43,118,115,111,114,121,82,103,70,108,53,122,114,111,81,99,109,108,85,48,104,109,66,110,52,103,102,88,67,69,50,76,56,89,75,77,78,120,67,73,72,108,118,10,103,87,90,97,74,118,52,88,107,114,116,71,102,104,80,97,117,57,99,71,112,100,73,120,75,55,74,76,117,86,82,69,50,77,106,122,120,102,73,104,110,69,111,79,120,48,68,101,48,65,81,116,87,112,56,101,102,90,76,103,90,86,48,81,10,77,73,82,107,103,77,101,122,79,81,102,100,86,106,98,84,99,72,77,47,107,113,104,115,97,82,70,100,75,104,49,49,97,48,76,99,115,108,72,75,43,72,43,112,104,97,117,57,81,108,68,111,89,119,80,54,97,54,53,80,49,66,105,77,10,87,119,73,68,65,81,65,66,77,65,48,71,67,83,113,71,83,73,98,51,68,81,69,66,67,119,85,65,65,52,73,66,65,81,65,103,109,70,72,83,102,80,75,84,120,119,78,119,98,122,85,115,116,81,90,81,47,112,79,112,113,70,47,68,10,90,110,117,102,74,68,122,47,106,75,110,70,107,97,107,120,70,81,52,89,81,66,105,114,116,100,97,83,89,86,109,109,103,87,52,66,97,80,104,48,84,118,120,106,65,113,70,50,49,112,78,99,99,50,54,71,79,65,79,80,43,108,106,69,10,49,78,105,89,75,70,114,111,122,87,89,53,120,108,82,69,105,68,74,79,98,108,48,103,115,106,70,105,112,118,87,53,53,72,87,117,97,51,114,68,103,79,49,99,104,115,87,43,101,84,55,66,77,115,55,69,68,89,121,122,57,74,87,100,10,86,51,104,68,70,105,82,120,72,53,47,116,121,79,80,73,84,72,118,68,112,108,121,121,104,66,110,89,51,80,121,115,78,85,109,97,108,97,55,103,77,98,86,79,88,102,74,106,50,116,119,68,90,100,43,87,72,99,117,68,114,104,101,116,10,75,76,89,118,51,50,112,43,89,115,119,83,109,79,83,47,117,52,88,99,73,98,117,109,87,54,114,115,121,101,82,114,55,72,71,47,78,55,65,76,65,69,83,111,72,112,121,99,49,90,50,68,74,122,84,112,78,106,55,97,83,114,67,51,10,76,103,49,43,113,81,107,71,54,119,114,103,122,86,121,101,117,66,119,68,88,112,106,98,109,83,111,80,49,85,73,113,80,102,106,74,116,104,82,79,98,108,120,110,113,118,79,120,121,80,106,120,103,75,73,113,10,45,45,45,45,45,69,78,68,32,67,69,82,84,73,70,73,67,65,84,69,45,45,45,45,45,10]},"key":{"type":"Buffer","data":[45,45,45,45,45,66,69,71,73,78,32,80,82,73,86,65,84,69,32,75,69,89,45,45,45,45,45,10,77,73,73,69,118,103,73,66,65,68,65,78,66,103,107,113,104,107,105,71,57,119,48,66,65,81,69,70,65,65,83,67,66,75,103,119,103,103,83,107,65,103,69,65,65,111,73,66,65,81,67,54,89,56,122,118,52,78,86,57,105,122,118,114,10,57,72,111,90,72,52,43,104,112,48,68,86,66,112,56,70,67,113,55,52,51,108,103,54,90,108,84,51,70,110,106,117,76,120,108,104,81,65,104,100,50,70,72,83,110,57,53,66,68,75,71,113,100,81,56,108,107,89,66,115,83,66,111,97,10,79,75,110,65,48,119,53,65,112,52,119,47,82,43,97,87,119,109,98,52,112,49,89,113,78,73,72,79,115,66,85,109,52,83,77,122,43,108,119,112,104,70,85,99,65,115,75,111,114,83,107,80,50,76,54,119,83,65,118,77,56,106,78,98,10,57,113,99,118,71,111,52,117,47,69,105,82,100,90,73,105,78,73,72,84,57,82,118,71,111,99,112,106,54,43,121,105,118,74,71,65,87,88,110,79,117,104,66,121,97,86,84,83,71,89,71,102,105,66,57,99,73,84,89,118,120,103,111,119,10,51,69,73,103,101,87,43,66,90,108,111,109,47,104,101,83,117,48,90,43,69,57,113,55,49,119,97,108,48,106,69,114,115,107,117,53,86,69,84,89,121,80,80,70,56,105,71,99,83,103,55,72,81,78,55,81,66,67,49,97,110,120,53,57,10,107,117,66,108,88,82,65,119,104,71,83,65,120,55,77,53,66,57,49,87,78,116,78,119,99,122,43,83,113,71,120,112,69,86,48,113,72,88,86,114,81,116,121,121,85,99,114,52,102,54,109,70,113,55,49,67,85,79,104,106,65,47,112,114,10,114,107,47,85,71,73,120,98,65,103,77,66,65,65,69,67,103,103,69,65,80,111,54,52,102,100,112,77,84,84,75,113,68,101,117,106,47,48,75,107,104,110,69,73,82,88,100,80,98,47,88,66,47,67,49,69,70,51,87,53,70,113,85,111,10,79,87,106,57,98,55,74,54,72,71,85,54,77,83,77,80,67,87,52,102,53,73,73,100,98,49,75,67,99,57,86,80,84,88,87,118,73,57,83,121,100,43,106,69,72,89,107,89,84,52,107,51,51,107,84,114,109,111,97,56,43,111,52,71,10,121,50,72,77,50,117,107,119,102,89,54,52,115,103,111,76,73,50,110,97,50,107,75,52,51,90,109,81,118,70,121,100,43,69,79,48,111,81,54,99,111,104,66,121,109,114,43,72,75,73,118,79,57,48,68,81,55,98,51,110,109,57,108,68,10,89,90,100,114,56,88,111,87,87,110,116,115,112,106,113,77,51,66,84,99,79,107,53,116,101,89,104,72,85,65,71,122,112,72,90,78,105,76,100,116,87,111,114,114,119,100,85,69,101,84,77,77,81,50,76,75,76,55,88,49,102,82,115,43,10,99,83,65,67,69,43,70,100,104,108,82,72,48,71,47,76,109,70,115,66,119,102,86,101,84,70,76,68,57,106,85,99,73,76,83,122,86,75,87,69,86,77,97,84,109,71,112,47,97,56,106,113,54,110,117,110,69,104,76,73,47,105,115,88,10,55,80,74,72,53,75,53,113,48,120,115,108,65,85,90,121,85,75,113,113,103,47,48,49,120,84,57,87,110,107,50,52,73,120,68,48,115,47,43,43,52,81,75,66,103,81,68,52,81,57,55,70,110,71,118,100,47,98,97,116,87,55,108,77,10,97,51,100,85,82,106,57,81,55,107,114,77,109,75,103,76,80,65,119,67,66,75,70,116,107,84,103,122,57,47,68,85,43,111,52,56,80,90,79,76,56,65,67,86,105,86,97,79,88,84,55,67,120,110,72,50,109,55,68,66,120,108,51,55,10,86,49,118,65,118,75,119,109,120,106,114,116,56,110,101,112,106,87,70,87,43,107,85,86,107,103,114,87,121,114,109,117,118,101,49,113,83,90,50,122,70,82,99,105,89,55,55,104,43,110,107,119,47,76,51,109,103,43,83,65,104,84,110,102,10,121,110,82,106,121,52,100,106,67,105,117,108,89,104,65,72,71,112,56,110,71,81,112,57,80,81,75,66,103,81,68,65,77,109,118,99,99,47,48,111,51,107,75,112,43,74,79,90,86,116,84,113,49,84,111,66,79,69,101,51,65,90,76,57,10,99,80,56,110,84,112,79,77,109,88,74,50,113,114,67,106,78,117,52,115,51,66,104,116,102,105,77,120,47,114,110,54,70,122,117,116,57,100,54,48,89,97,111,49,119,115,105,112,100,78,110,106,118,49,119,110,74,73,114,81,121,73,52,73,10,48,97,84,57,100,105,110,107,68,50,49,109,68,120,97,74,55,75,84,50,89,111,71,56,47,97,65,77,67,108,72,106,54,72,53,84,83,50,117,84,75,48,83,82,89,101,82,88,101,88,56,98,113,72,82,110,109,83,97,111,56,65,122,73,10,74,117,112,75,104,73,106,53,100,119,75,66,103,68,72,112,115,48,103,88,103,114,104,71,52,103,116,73,102,97,67,88,109,111,52,101,56,87,118,98,47,76,51,86,107,122,78,118,66,120,115,65,119,49,79,55,57,111,105,56,79,72,99,90,10,83,75,57,106,48,100,52,52,105,109,87,71,68,120,106,103,78,108,89,67,102,55,99,77,53,105,83,80,78,83,88,114,69,107,57,86,110,50,98,77,81,57,122,67,43,114,118,106,54,77,89,76,50,119,102,84,76,77,113,121,82,49,75,83,10,98,77,69,74,117,43,76,100,81,113,70,118,88,70,107,105,101,109,115,87,53,84,99,76,72,85,50,90,101,50,69,54,50,116,117,86,100,56,113,53,113,76,121,47,85,109,109,98,79,74,81,114,118,75,103,104,65,111,71,66,65,75,82,99,10,79,105,116,98,115,90,112,54,103,65,51,48,43,116,119,43,67,110,85,77,104,98,56,51,84,118,84,115,122,114,81,89,74,115,117,74,103,100,114,82,43,114,89,75,103,71,89,68,101,113,107,52,83,49,101,80,99,67,43,52,65,51,107,103,10,49,122,79,77,79,76,105,80,99,77,122,113,49,48,107,55,71,88,54,80,84,104,74,88,83,76,77,70,88,53,109,104,70,118,82,43,85,90,75,114,115,115,86,57,106,54,118,66,105,77,122,47,76,113,51,100,81,122,111,111,116,83,69,117,10,50,75,69,73,116,87,85,48,115,106,50,86,116,110,48,114,57,73,120,70,103,99,53,54,104,84,111,104,108,118,121,118,99,116,114,111,47,109,52,47,65,111,71,66,65,74,85,78,102,113,70,79,77,54,73,112,115,50,75,104,75,67,53,82,10,118,114,81,103,51,104,110,53,74,82,52,88,114,99,109,68,52,111,109,66,52,70,53,48,87,55,48,89,74,89,87,67,98,55,86,109,97,113,102,73,115,66,119,84,115,113,110,83,98,102,83,106,97,47,101,87,101,50,103,97,77,76,78,57,10,75,116,99,117,85,106,85,50,98,90,107,113,57,52,88,105,57,68,115,52,80,50,119,103,47,75,67,55,43,119,47,109,79,115,108,100,107,122,111,54,87,102,75,107,55,65,102,107,101,112,112,72,114,110,99,80,74,72,107,90,80,78,71,115,10,90,73,53,111,77,100,84,57,105,78,106,77,78,110,106,47,101,86,121,82,81,113,56,78,10,45,45,45,45,45,69,78,68,32,80,82,73,86,65,84,69,32,75,69,89,45,45,45,45,45,10]},"audience":"https://accounts.zohoportal.com/accounts/csamlrequest/10051796326","recipient":"https://accounts.zohoportal.com/accounts/csamlrequest/10051796326","destination":"https://accounts.zohoportal.com/accounts/csamlrequest/10051796326","acsUrl":"https://accounts.zohoportal.com/accounts/csamlrequest/10051796326","allowRequestAcsUrl":true,"digestAlgorithm":"sha256","signatureAlgorithm":"rsa-sha256","signResponse":true,"encryptAssertion":false,"encryptionAlgorithm":"http://www.w3.org/2001/04/xmlenc#aes256-cbc","keyEncryptionAlgorithm":"http://www.w3.org/2001/04/xmlenc#rsa-oaep-mgf1p","lifetimeInSeconds":3600,"authnContextClassRef":"urn:oasis:names:tc:SAML:2.0:ac:classes:PasswordProtectedTransport","includeAttributeNameFormat":true,"postEndpointPath":"/saml/sso","redirectEndpointPath":"/saml/sso","logoutEndpointPaths":{}}`;
const samlOptions = JSON.parse(idpOptJSON);
const idpOptions = {
  issuer: samlOptions.issuer,
  serviceProviderId: samlOptions.serviceProviderId || samlOptions.audience,
  cert: samlOptions.cert,
  key: samlOptions.key,
  audience: samlOptions.audience,
  recipient: samlOptions.acsUrl,
  destination: samlOptions.acsUrl,
  acsUrl: samlOptions.acsUrl,
  sloUrl: samlOptions.sloUrl,
  RelayState: samlOptions.relayState,
  allowRequestAcsUrl: !samlOptions.disableRequestAcsUrl,
  digestAlgorithm: 'sha256',
  signatureAlgorithm: 'rsa-sha256',
  signResponse: samlOptions.signResponse,
  encryptAssertion: samlOptions.encryptAssertion,
  encryptionCert: samlOptions.encryptionCert,
  encryptionPublicKey: samlOptions.encryptionPublicKey,
  encryptionAlgorithm: 'http://www.w3.org/2001/04/xmlenc#aes256-cbc',
  keyEncryptionAlgorithm: 'http://www.w3.org/2001/04/xmlenc#rsa-oaep-mgf1p',
  lifetimeInSeconds: 3600,
  authnContextClassRef: samlOptions.authnContextClassRef,
  authnContextDecl: samlOptions.authnContextDecl,
  includeAttributeNameFormat: true,
  profileMapper: SimpleProfileMapper.fromMetadata(samlOptions.config?.metadata),
  postEndpointPath: '/http-samlRequest',
  redirectEndpointPath: '/http-samlRequest',
  logoutEndpointPaths: samlOptions.sloUrl
    ? {
        redirect: IDP_PATHS.SLO,
        post: IDP_PATHS.SLO,
      }
    : {},
  getUserFromRequest: function (req: {user: any}) {
    return req.user;
  },
  getCredentials2: function (
    issuer: any,
    sessionIndices: any[],
    nameId: any,
    cb: (arg0: null, arg1: {nameID: any; sessionIndex: any}) => any
  ) {
    return cb(null, {
      nameID: nameId,
      sessionIndex: sessionIndices[0],
    });
  },
  getPostURL: function (
    audience: any,
    authnRequestDom: any,
    req: {authnRequest: {acsUrl: any}; idp: {options: {acsUrl: any}}},
    callback: (arg0: null, arg1: any) => any
  ) {
    return callback(
      null,
      req.authnRequest && req.authnRequest.acsUrl ? req.authnRequest.acsUrl : req.idp.options.acsUrl
    );
  },
  transformAssertion: function (assertionDom: {
    createElementNS: (arg0: string, arg1: string) => any;
    getElementsByTagName: (arg0: string) => any[];
  }) {
    if (samlOptions.authnContextDecl) {
      var declDoc;
      try {
        declDoc = new DOMParser().parseFromString(samlOptions.authnContextDecl);
      } catch (err) {
        console.log('Unable to parse Authentication Context Declaration XML', err);
      }
      if (declDoc) {
        const authnContextDeclEl = assertionDom.createElementNS(
          'urn:oasis:names:tc:SAML:2.0:assertion',
          'saml:AuthnContextDecl'
        );
        authnContextDeclEl.appendChild(declDoc.documentElement);
        const authnContextEl = assertionDom.getElementsByTagName('saml:AuthnContext')[0];
        authnContextEl.appendChild(authnContextDeclEl);
      }
    }
  },
  responseHandler: function (
    response: {toString: (arg0: string | undefined) => any},
    opts: {postUrl: any; RelayState: any},
    req: any,
    res: {render: (arg0: string, arg1: {AcsUrl: any; SAMLResponse: any; RelayState: any}) => void},
    next: any
  ) {
    console.log(
      dedent(`
                              Sending SAML Response to {cyan ${opts.postUrl}} =>
                                {bold RelayState} =>
                                  {cyan ${opts.RelayState || UNDEFINED_VALUE}}
                                {bold SAMLResponse} =>`)
    );

    console.log(prettyPrintXml(response.toString('base64'), 4));

    res.render('samlresponse', {
      AcsUrl: opts.postUrl,
      SAMLResponse: response.toString('base64'),
      RelayState: opts.RelayState,
    });
  },
};
const getParticipant = function (req: express.Request) {
  return {
    serviceProviderId: req.idp.options.serviceProviderId,
    sessionIndex: getSessionIndex(req),
    //TODO: fill in the rest
    nameId: req.authId?.name,
    // nameIdFormat: req.user.nameIdFormat,
    serviceProviderLogoutURL: req.idp.options.sloUrl,
  };
};
const generateSamlResponse = function (req: express.Request, res: express.Response, next: any) {
  console.log('in generateSamlResponse');
  const authOptions = extend({}, req.idp.options);
  authOptions.inResponseTo = req.authnRequest.id;
  if (req.idp.options.allowRequestAcsUrl && req.authnRequest.acsUrl) {
    authOptions.acsUrl = req.authnRequest.acsUrl;
    authOptions.recipient = req.authnRequest.acsUrl;
    authOptions.destination = req.authnRequest.acsUrl;
    authOptions.forceAuthn = req.authnRequest.forceAuthn;
  }
  if (req.authnRequest.relayState) {
    authOptions.RelayState = req.authnRequest.relayState;
  }

  if (!authOptions.encryptAssertion) {
    delete authOptions.encryptionCert;
    delete authOptions.encryptionPublicKey;
  }

  // Set Session Index
  authOptions.sessionIndex = getSessionIndex(req);

  // Keep calm and Single Sign On
  console.log();
  const a = auth(authOptions);
  a(req, res, next);
};

const parseSamlRequest = function (req: express.Request, res: express.Response, next: any) {
  console.log('in parseSamlRequest');

  // functions
  //   .runWith({
  //     // Ensure the function has enough memory and time
  //     // to process large files
  //     timeoutSeconds: 300,
  //     memory: '1GB',
  //   })
  //   .storage.object()
  //   .onFinalize(object => {
  //     // Do some complicated things that take a lot of memory and time
  try {
    const b = Buffer.from(req.body.SAMLRequest, 'base64');
    const inflated = pako.inflateRaw(b, {to: 'string'});
    req.body.SAMLRequest = Buffer.from(inflated);
    parseRequest(req, function (err, data) {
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
      generateSamlResponse(req, res, next);
      //TODO: generate response
      //return showUser(req, res, next);
    });
  } catch (e) {
    console.log(e);
  }
  // });
};

const samlRequestInt = functions.https.onRequest(async (req, res) => {
  console.log(req.uid);
  res.json({result: req.authId});
});

app.use(function (req: express.Request, res, next) {
  req.user = req.authId; //samlOptions.config?.user;
  // req.metadata = samlOptions.config.metadata;
  req.idp = {options: idpOptions};
  req.participant = getParticipant(req);
  next();
});

app.post('/sso', parseSamlRequest);

const applyMiddleware = (handler: (arg0: any, arg1: any) => any) => (req: any, res: any) => {
  return authMiddleware(req, res, () => {
    return handler(req, res);
  });
};
// export const samlRequest =
export const samlRequest = functions.https.onRequest(app);
export const samlRequest3 = functions.https.onRequest(applyMiddleware(samlRequestInt));
// export const samlRequest2 = samlRequestInt;
