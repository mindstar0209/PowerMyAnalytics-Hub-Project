import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {GoogleAccount} from './google.account';
import * as httpErrors from 'http-errors';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

// When adding new scope for a connector - all old clients will stop reporting for this connector -> add it as "other_<connector type>"
export const CONNECTOR_AUTH_SCOPES: Dictionary<string[]> = {
  basic: ['profile', 'openid', 'email'],
  google_ads: ['https://www.googleapis.com/auth/adwords'],
  google_mybusiness: ['https://www.googleapis.com/auth/business.manage'],
  google_analytics: ['https://www.googleapis.com/auth/analytics', 'https://www.googleapis.com/auth/analytics.edit'],
  google_analytics4: ['https://www.googleapis.com/auth/analytics', 'https://www.googleapis.com/auth/analytics.edit'],
  google_ga_importer: ['https://www.googleapis.com/auth/analytics', 'https://www.googleapis.com/auth/analytics.edit'],
  google_searchconsole: ['https://www.googleapis.com/auth/webmasters.readonly'],
  google_youtube: ['https://www.googleapis.com/auth/youtube'],
  other_google_youtube: [
    'https://www.googleapis.com/auth/youtubepartner',
    'https://www.googleapis.com/auth/yt-analytics-monetary.readonly',
  ],
  google_bigquery: ['https://www.googleapis.com/auth/bigquery', 'https://www.googleapis.com/auth/bigquery.insertdata'],
};

export abstract class GoogleConnector extends Connector<GoogleAccount> {
  verifyScopes(account: GoogleAccount) {
    const scopes = CONNECTOR_AUTH_SCOPES[this.type];
    if (scopes.some(scope => !account.token.scope.includes(scope))) {
      throw new httpErrors.BadRequest(
        `Missing ${
          this.metadata.title
        } Scopes | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/error-missing-${this.metadata.websiteType.replace(
          /_/g,
          '-'
        )}-scopes`
      );
    }
  }
}
