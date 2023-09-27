import * as httpErrors from 'http-errors';
import {OAUTH_REDIRECT_URI} from './config';

export class TemporaryError extends Error {
  temporary = true;
}

export class TryAgainSoonError extends TemporaryError {
  constructor(message?: string) {
    super(message ? `TryAgainSoon Error - ${message}` : 'TryAgainSoon Error');
  }
}

export class TryAgainSoonResetAuxiliaryError extends TemporaryError {
  constructor(message?: string) {
    super(message ? `TryAgainSoonResetAuxiliary Error - ${message}` : 'TryAgainSoonResetAuxiliary Error');
  }
}

export class TooManyRequestsError extends TemporaryError {
  code = 429;
}

export class UnrecoverableError extends Error {
  permanent = true;
}

export class CodedError extends Error {
  constructor(public code: number, message?: string) {
    super(`Code: ${code}; Message: ${message}`);
  }
}

export class SubscriptionExpiredError extends httpErrors.Forbidden {
  constructor(subscriptionId: string, organizationId: string, userEmail: string) {
    super(`Your subscription has expired!
    Please proceed to https://hub.powermyanalytics.com/organizations/${organizationId}/billing in order to continue using our service.
    (Your subscription ID is ${subscriptionId} and your email is ${userEmail})`);
  }
}

export class MissingParamError extends httpErrors.BadRequest {
  constructor(public param: string) {
    super(param + ' parameter missing');
  }
}

export class NoAccountError extends UnrecoverableError {
  code = 400;

  constructor(service: string) {
    super(`Please re-authenticate to ${service} at ${OAUTH_REDIRECT_URI}${service}`);
  }
}

export class NotImplementedError extends UnrecoverableError {
  constructor() {
    super('Function is not implemented!');
  }
}

export class ExportError extends Error {
  messages: string[]; // Multiple messages for multiple exported reports

  constructor(errors: string[]) {
    const message = 'The export had ' + errors.length.toString() + ' errors';
    super(message);

    this.messages = errors;
  }
}
export class AuthorizationError extends UnrecoverableError {
  code = 401;

  constructor(message?: string) {
    super(message ? `Authorization Error - ${message}` : 'Authorization Error');
  }
}
