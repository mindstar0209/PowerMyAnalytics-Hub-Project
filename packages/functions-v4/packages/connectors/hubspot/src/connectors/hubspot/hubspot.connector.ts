import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {HubspotProvider} from '../../provider/hubspot.provider';
import {HubspotConnectorConfig} from './config/hubspot.config';
import {HubspotConnectorSchema} from './schema/hubspot.schema';
import {HubspotAccount} from '../../hubspot.account';
import {HubspotSourcesReport} from './reports/sources.report';
import {HubspotFormsDailyReport} from './reports/forms_daily.report';
import {HubspotListsReport} from './reports/lists.report';
import {HubspotEmailsStatsReport} from './reports/emails_stats.report';
import {HubspotLandingPagesReport} from './reports/landing_pages.report';
import {HubspotGeoReport} from './reports/geo.report';
import {HubspotUtmCampaignReport} from './reports/utm_campaign.report';
import {HubspotUtmSourceReport} from './reports/utm_source.report';
import {HubspotUtmMediumReport} from './reports/utm_medium.report';
import {HubspotUtmContentReport} from './reports/utm_content.report';
import {HubspotUtmTermReport} from './reports/utm_term.report';
import {HubspotFormsReport} from './reports/forms.report';
import {HubspotPagesReport} from './reports/pages.report';
import {HubspotContactsReport} from './reports/contacts.report';
import {HubspotCompaniesReport} from './reports/companies.report';
import {HubspotDealsReport} from './reports/deals.report';
import {HubspotTicketsReport} from './reports/tickets.report';
import {HubspotPostsReport} from './reports/posts.report';
import {HubspotLandingPagesDimensionsReport} from './reports/landing_pages_dimensions.report';
import {HubspotLineItemsReport} from './reports/line_items.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {HubSpotTrafficSource} from './constants';
import {HubspotCustomObjectsReport} from './reports/custom_obj.report';
import {Storage} from '@google-cloud/storage';

export class HubspotConnector extends Connector<HubspotAccount> {
  type = 'hubspot';

  provider = new HubspotProvider();
  metadata = new Metadata(this.type, 'HubSpot');

  config = new HubspotConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = HubspotConnectorSchema;
  secrets = ['HUBSPOT_CLIENT_SECRET'];

  reports = [
    new HubspotSourcesReport(),
    new HubspotFormsDailyReport(),
    new HubspotListsReport(),
    new HubspotEmailsStatsReport(),
    new HubspotLandingPagesReport(),
    new HubspotGeoReport(),
    new HubspotUtmCampaignReport(),
    new HubspotUtmSourceReport(),
    new HubspotUtmMediumReport(),
    new HubspotUtmContentReport(),
    new HubspotUtmTermReport(),
    new HubspotFormsReport(),
    new HubspotPagesReport(),
    new HubspotContactsReport(),
    new HubspotCompaniesReport(),
    new HubspotDealsReport(),
    new HubspotTicketsReport(),
    new HubspotPostsReport(),
    new HubspotLandingPagesDimensionsReport(),
    new HubspotLineItemsReport(),
  ];

  dataStudioConfig = {
    appsScriptId: '1cjLWwVnL0VrEB8ZgNdaAH4nK1Oa1Jz5i-NN4_j_Ns_MXiybG4z5fbnYE',
    deploymentId: 'AKfycbxChM73nXmLYWEIk5QcfLY-tKlmYtBo0xOGTHumDhx6c7wANjiwxoVF1cXn3wxV_V64',
    templateId: 'f714814e-74d4-4c01-a722-44a0dd66a7ce',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, store: Storage) {
    super(database, firestore, auth, store);
    this.init();
    this.fallbackReport = new HubspotCustomObjectsReport();
  }

  async formatReportData(data: Dictionary[]) {
    if (data.length > 0) {
      const source = 'hs_analytics_source';
      if (source in data[0]) {
        // if field in requested fields
        data.forEach(
          datum =>
            (datum[source] = HubSpotTrafficSource[datum[source]] ? HubSpotTrafficSource[datum[source]] : datum[source])
        ); // make readable source
      }
    }

    return data;
  }
}
