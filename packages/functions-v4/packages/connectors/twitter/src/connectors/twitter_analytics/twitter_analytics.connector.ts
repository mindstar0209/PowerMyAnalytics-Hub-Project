import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {TwitterProvider} from '../../provider/twitter.provider';
import {TwitterConnectorConfig} from './config/twitter_analytics.config';

import {TwitterAccount} from '../../twitter.account';
import {TwitterAccountReport} from './reports/account.report';
import {TwitterTweetsReport} from './reports/tweets.report';
import {TwitterTweetsOrganicReport} from './reports/tweets_organic.report';
import {Storage} from '@google-cloud/storage';

export class TwitterConnector extends Connector<TwitterAccount> {
  type = 'twitter_analytics';

  provider = new TwitterProvider();
  metadata = new Metadata(this.type, 'Twitter Analytics', this.provider.metadata.color, {
    websiteType: 'twitter',
  });

  config = new TwitterConnectorConfig();

  customSchema = require('./schema/schema.json');

  secrets = ['TWITTER_CLIENT_SECRET'];

  reports = [new TwitterAccountReport(), new TwitterTweetsReport(), new TwitterTweetsOrganicReport()];

  dataStudioConfig = {
    appsScriptId: '1Q6Z7h9SVjIgPIQrbV5Csp8zZnl49goemfeQsTTF6oWzbWsli6ww7ftQC',
    deploymentId: 'AKfycbyuHGP0JwDlevtwlwY-jI_dHqEokgcyG3l_ejBC8_cSY78UrbB8i17c',
    templateId: '4eab51c1-f36a-42da-9e88-ab32f2cf2a1d',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }
}
