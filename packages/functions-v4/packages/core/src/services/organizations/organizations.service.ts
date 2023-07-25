import {OrganizationDocument} from '@pma/shared/types/organization';
import {CollectionService} from '../collection/collection.service';
import {toShortISO} from '@pma/shared/utils/date/date';
import {DocumentSnapshot} from '@firebase/firestore-types';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {LogsService} from '@pma-functions/logs/src/logs.service';
import * as httpErrors from 'http-errors';
import * as admin from 'firebase-admin';
const FieldPath = admin.firestore.FieldPath;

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

  async updateUsage(id: string, accountId: string, type: string, obj: Dictionary<string>): Promise<any> {
    const date = toShortISO(new Date());

    const updateObj: Dictionary<any> = {};
    for (const [key, name] of Object.entries(obj)) {
      // TODO Asking Amit how to handle it properly https://github.com/Power-My-Analytics/issues/issues/3887#issuecomment-1647661319
      /** ADDED FROM V3 **/
      updateObj[`connections.${accountId}.usage.${type}.${key}`] = date;
      if (name) {
        updateObj[`connections.${accountId}.usageNames.${type}.${key}`] = name;
      }
      // TODO remove the above usage updated on each connection level. Only keep org level
      /** ADDED FROM V3 DONE **/
      updateObj[`usage.${type}.${accountId}.${key}`] = {date, name: name === undefined ? null : name, isActive: true};
    }

    // Log usage changes
    const ref = this.ref(id);
    return Promise.all([
      this.update(id, updateObj),
      LogsService.log(ref, 'organization.usageUpdated', {type, accountId, obj, date, isActive: true}),
    ]);
  }

  async filterActive(organizationIds: string[]): Promise<DocumentSnapshot<OrganizationDocument>[]> {
    const query = await this.collection
      .where(FieldPath.documentId(), 'in', organizationIds)
      .where('billing.status', 'in', ['live', 'trial'])
      .get();

    return query.docs;
  }

  async listActive(): Promise<DocumentSnapshot<OrganizationDocument>[]> {
    const query = await this.collection.where('billing.status', 'in', ['live', 'trial']).get();

    if (query.docs.length === 0) {
      throw new httpErrors.NotFound("Couldn't find any active organization");
    }

    return query.docs;
  }

  async listActiveIds(): Promise<string[]> {
    return (await this.listActive()).map(d => d.id);
  }
}
