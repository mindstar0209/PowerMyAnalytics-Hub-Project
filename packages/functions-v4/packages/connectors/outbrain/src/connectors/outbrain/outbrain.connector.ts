import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {OutbrainProvider} from '../../provider/outbrain.provider';
import {OutbrainConnectorConfig} from './config/outbrain.config';
import {OutbrainConnectorSchema} from './schema/outbrain.schema';
import {OutbrainAccount} from '../../outbrain.account';
import {OutbrainPerformanceReport} from './reports/performance.report';
import {OutbrainPerformancePublishersReport} from './reports/performance_publishers.report';
import {OutbrainPerformancePlatformsReport} from './reports/performance_platforms.report';
import {OutbrainPerformanceGeoReport} from './reports/performance_geo.report';
import {OutbrainPerformanceContentReport} from './reports/performance_content.report';
import {OutbrainCampaignsReport} from './reports/campaigns.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {Storage} from '@google-cloud/storage';

export class OutbrainConnector extends Connector<OutbrainAccount> {
  type = 'outbrain';

  provider = new OutbrainProvider();
  metadata = new Metadata(this.type, 'Outbrain');

  config = new OutbrainConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = OutbrainConnectorSchema;

  reports = [
    new OutbrainPerformanceReport(),
    new OutbrainPerformancePublishersReport(),
    new OutbrainPerformancePlatformsReport(),
    new OutbrainPerformanceGeoReport(),
    new OutbrainPerformanceContentReport(),
    new OutbrainCampaignsReport(),
  ];

  // TODO implement
  // googleAnalyticsConfig = {
  //   date: [this.dateColumn],
  //   source: ['utm_source'],
  //   medium: ['utm_medium'],
  //   campaign: ['utm_campaign', 'campaign_name'],
  //   adContent: ['utm_content'],
  //   keyword: ['utm_term'],
  //   adDestinationUrl: ['destination_url'],
  //   adCost: ['spend'],
  //   adClicks: ['clicks'],
  //   impressions: ['impressions'],
  // };

  dataStudioConfig = {
    appsScriptId: '1AclEBFMKElRCkPsIkJkrJ3sFMS8nrmEWvq13ITv5VwpboH0Ny_xiSg6y',
    deploymentId: 'AKfycbzdiZ9R5_0ePBia2qJpiZck65KzSyNOQ6w3N91mqEMvmFEa4zkH8B-e57naQXELVnKS',
    templateId: '7066484c-5910-4394-832e-0fba7fb32662',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }

  async formatReportData(data: Dictionary[], account?: OutbrainAccount, config?: any) {
    // Expand custom conversions fields
    return data.map(datum => {
      if (datum.custom) {
        const expanded: any = JSON.parse(datum.custom);
        return {...datum, ...expanded};
      }
      return datum;
    });
  }
}
