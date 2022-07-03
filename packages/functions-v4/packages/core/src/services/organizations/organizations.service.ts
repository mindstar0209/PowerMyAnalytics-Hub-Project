import {OrganizationDocument} from '@pma/shared/lib/types/organization';
import {CollectionService} from '../collection/collection.service';
import {toShortISO} from '@pma/shared/lib/utils/date/date';
import {DocumentSnapshot} from '@firebase/firestore-types';
import {Dictionary} from '@pma/shared/lib/interfaces/dictionary.interface';
import {LogsService} from '@pma-functions/logs/lib/src/logs.service';

export class OrganizationsService extends CollectionService<OrganizationDocument> {
  constructor() {
    super('organizations');
  }

  async updateIntegrationUsage(organization: DocumentSnapshot<OrganizationDocument>, integration: string) {
    const now = new Date();
    const today = toShortISO(now);
    const currentIntegrations = organization.get('integrations');

    if (!currentIntegrations || !(integration in currentIntegrations)) {
      // Set up new integration
      return this.update(organization.id, {
        [`integrations.${integration}`]: {
          usedFirst: now,
          usedLast: now,
          status: 'trial',
        },
      });
    }

    // Update last used if necessary
    const lastUsedDate = toShortISO(currentIntegrations[integration].usedLast.toDate());
    if (lastUsedDate !== today) {
      return this.update(organization.id, {
        [`integrations.${integration}.usedLast`]: now,
      });
    }
  }

  // TODO test
  async updateUsage(id: string, accountId: string, type: string, obj: Dictionary<string>): Promise<any> {
    const date = toShortISO(new Date());

    const updateObj: Dictionary<any> = {};
    for (const [key, name] of Object.entries(obj)) {
      updateObj[`usage.${type}.${accountId}.${key}`] = {date, name: name === undefined ? null : name, isActive: true};
    }

    // Log usage changes
    const ref = this.ref(id);
    return Promise.all([
      this.update(id, updateObj),
      LogsService.log(ref, 'organization.usageUpdated', {type, accountId, obj, date, isActive: true}),
    ]);
  }
}
