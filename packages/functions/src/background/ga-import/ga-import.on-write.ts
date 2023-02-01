import {DocumentSnapshot} from 'firebase-functions/lib/v1/providers/firestore';
import {OnWriteDocument} from '../on-write.documennt';
import {GoogleAnalyticsImportDocument} from '../../../../shared/types/import';
import {GoogleAnalyticsImporter} from '../../connectors/google/google.analytics.imports';
import {GaImportsService} from '../../services/ga-imports.service';
import {Tasker} from '../tasker/tasker';

export class OnWriteGAImport extends OnWriteDocument {
  entity = 'Google Analytics Import';

  updateFieldsTriggers = [
    {
      description: 'Import Google Analytics Settings Changed',
      fields: ['ga'],
      handler: this.onUpdateGAFields.bind(this),
    },
  ];

  constructor(private gaImporter: GoogleAnalyticsImporter, private tasker: Tasker) {
    super();
  }

  async onCreate(): Promise<any> {
    return Promise.all([this.logCreation(), this.initialBackfill(), this.onUpdateGAFields()]);
  }

  async initialBackfill() {
    const data: any = this.snapshot.after.data();
    if (data.migrationDetails) {
      console.log('Skipping initial backfill because of migration');
      return;
    }

    console.log('Creating initial backfill');
    const tasks = await this.gaImporter.initialTasks(this.snapshot.after);
    return this.tasker.create(tasks.map(t => ({...t, priority: true})));
  }

  async logCreation() {
    return GaImportsService.logCreation(this.snapshot.after.ref);
  }

  /**
   * When Import Google Analytics Settings Changed
   */
  async onUpdateGAFields() {
    const after = this.snapshot.after.data() as GoogleAnalyticsImportDocument;
    const account: DocumentSnapshot = (await after.account.get()) as any;
    const {accountId, webPropertyId, dataSourceId, profileId} = after.ga;
    let accountName = null,
      webPropertyName = null,
      internalWebPropertyId = null,
      dataSourceName = null,
      profileName = null;

    const gaAccounts = await this.gaImporter.gaAccounts(account).catch(e => []);
    const gaAccount = gaAccounts.find(({id}) => id === accountId);
    if (gaAccount) {
      accountName = gaAccount.name;
      const gaWebProperty = gaAccount.properties.find(({id}) => id === webPropertyId);
      if (gaWebProperty) {
        webPropertyName = gaWebProperty.name;
        internalWebPropertyId = gaWebProperty.internalWebPropertyId;
      }
    }

    // If account and property do exist
    if (accountName && webPropertyName) {
      const gaDataSources = await this.gaImporter.gaDataSources(account, accountId, webPropertyId).catch(e => []);
      const gaDataSource = gaDataSources.find(({id}) => id === dataSourceId);
      if (gaDataSource) {
        dataSourceName = gaDataSource.name;
      }

      const gaProfiles = await this.gaImporter.gaProfiles(account, accountId, webPropertyId).catch(e => []);
      const gaProfile = gaProfiles.find(({id}) => id === profileId);
      if (gaProfile) {
        profileName = gaProfile.name;
      }
    }

    return GaImportsService.update(this.snapshot.after.ref.id, {
      gaData: {
        accountName,
        webPropertyName,
        internalWebPropertyId,
        dataSourceName,
        profileName,
      },
    });
  }
}
