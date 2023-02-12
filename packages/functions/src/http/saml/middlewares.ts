import * as express from 'express';
import {idpOptions} from './config';

export const samlConfigMiddleware = function (req: express.Request, res: express.Response, next: express.NextFunction) {
  req.user = req.authId;
  req.idp = {options: idpOptions};
  req.participant = getParticipant(req);
  next();
};

const getParticipant = function (req: express.Request) {
  type User = {
    userName: string;
    nameIdFormat: string;
  } | null;
  const user: User = req?.user as User;

  return {
    serviceProviderId: req.idp.options.serviceProviderId,
    serviceProviderLogoutURL: req.idp.options.sloUrl,
    nameId: user?.userName,
    nameIdFormat: user?.nameIdFormat,
    sessionIndex: 0, //default - not using sessions
  };
};
