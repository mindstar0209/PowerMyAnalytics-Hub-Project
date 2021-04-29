import {admin} from '../firebase';
import {EntityNotFoundError} from '../utils/errors/errors';
import {LogsService} from './logs/logs.service';
import {OrganizationsService} from './organizations/organizations.service';

export class SheetsService {
  /**
   Collection 'sheets' contains usage and trigger info for each spreadsheet
   */
  static collection = admin.firestore().collection('sheets');

  /**
   * Get all active docs for organizationId
   */
  static async getFromOrganization(organizationId: string) {
    const organizationRef = OrganizationsService.organizationRef(organizationId);

    const query = await SheetsService.collection
      .where('organizations', 'array-contains', organizationRef)
      .where('status', '==', 'active')
      .get();

    return query.docs;
  }

  /**
   * Get all document data from snapshot, mapping organization refs to organizations IDs
   */
  static async getDocumentData(docSnapshot: FirebaseFirestore.DocumentSnapshot) {
    const data = docSnapshot.data();
    if (!data) {
      return {};
    }

    data.organizations = data.organizations.map((org: any) => org.id);
    data.updatedAt = data.updatedAt ? data.updatedAt.toDate() : new Date();
    data.createdAt = data.createdAt ? data.createdAt.toDate() : new Date();
    data.accessedAt = data.accessedAt ? data.accessedAt.toDate() : new Date();
    return data;
  }

  /**
   * Get single doc for spreadsheetId
   */
  static async getFromSpreadsheet(spreadsheetId: string, userId: string, isAllData = false) {
    const query = await SheetsService.collection
      .where('spreadsheetId', '==', spreadsheetId)
      .where('users', 'array-contains', userId)
      .limit(1)
      .get();

    if (query.docs.length === 0) {
      throw new EntityNotFoundError(`Spreadsheet ${spreadsheetId} not found for user ${userId}`);
    }

    if (isAllData) {
      return this.getDocumentData(query.docs[0]);
    } else {
      return query.docs[0];
    }
  }

  /**
   * Get single doc for refreshTriggerId
   */
  static async getFromTrigger(refreshTriggerId: string, isAllData = false) {
    const query = await SheetsService.collection
      .where('refreshTriggerId', '==', refreshTriggerId)
      .limit(1)
      .get();

    if (query.docs.length === 0) {
      throw new EntityNotFoundError('sheets');
    }

    if (isAllData) {
      return this.getDocumentData(query.docs[0]);
    } else {
      return query.docs[0];
    }
  }

  /**
   * Get all active Google sheets documents to check their status
   */
  static async getListCheckStatus() {
    const query = await SheetsService.collection
      .where('platform', '==', 'sheets')
      .where('status', '==', 'active')
      .get();

    if (query.docs.length === 0) {
      throw new EntityNotFoundError('sheets');
    }

    return query.docs.map(doc => {
      return this.getDocumentData(doc);
    });
  }

  /**
   * Update sheet usage
   */
  static async updateUsage(
    updateType: string, platform: string,
    spreadsheetId: string, spreadsheetName: string, spreadsheetOwner: string, spreadsheetEditors: string,
    apiKey: string, organizationId: string, userId: string, connectors: string[], status: string): Promise<any> {
    // Synchronize connectors used, and add to organizations and users

    const updateFields = {spreadsheetId, spreadsheetName, spreadsheetOwner, spreadsheetEditors, platform, connectors};
    const docRef = await SheetsService.getDocFromSpreadsheet(spreadsheetId);
    const organizationRef = OrganizationsService.organizationRef(organizationId);

    // This is either an 'update' (report create/update), or 'access' (the add-on was loaded and contained a report)

    switch (updateType) {
      case 'update':
        await docRef.update({
          ...updateFields,
          users: admin.firestore.FieldValue.arrayUnion(userId),
          organizations: admin.firestore.FieldValue.arrayUnion(organizationRef),
          updatedAt: new Date(),
          accessedAt: new Date()
        });

        // Log report create/update
        await LogsService.log(docRef, 'sheets.updateReport', {spreadsheetId});
        break;

      case 'access':
        await docRef.update({
          ...updateFields,
          users: admin.firestore.FieldValue.arrayUnion(userId),
          organizations: admin.firestore.FieldValue.arrayUnion(organizationRef),
          accessedAt: new Date()
        });
        break;

      case 'status':
        await docRef.update({
          status,
          updatedAt: new Date(),
        });
        break;
    }

    return docRef.id;
  }

  /**
   * Update sheet trigger
   */
  static async updateTrigger(
    spreadsheetId: string, platform: string,
    refreshTriggerId: string, refreshSchedule: string, refreshTimezone: string, refreshApiKey: string, email: any): Promise<any> {
    // Update trigger info

    const updateFields = {spreadsheetId, platform, refreshTriggerId, refreshSchedule, refreshTimezone, refreshApiKey, email};

    const docRef = await SheetsService.getDocFromSpreadsheet(spreadsheetId);
    await docRef.set(updateFields, {merge: true});

    // Log schedule update

    await LogsService.log(docRef, 'sheets.updateSchedule', {spreadsheetId, refreshSchedule});

    return docRef.id;
  }

  /**
   * Delete the doc for spreadsheetId
   */

  static async delete(spreadsheetId: string): Promise<any> {
    const docRef = await SheetsService.getDocFromSpreadsheet(spreadsheetId);
    await docRef.delete();

    // Log delete

    await LogsService.log(docRef, 'sheets.delete', {spreadsheetId});

    return 'deleted';
  }

  /**
   * Get doc ref from spreadsheetId
   */
  private static async getDocFromSpreadsheet(spreadsheetId: string) {
    const query = await SheetsService.collection
      .where('spreadsheetId', '==', spreadsheetId)
      .limit(1)
      .get();

    // Create a doc if it does not exist

    if (query.docs.length === 0) {
      const docRef = await SheetsService.collection.add({
        spreadsheetId,
        createdAt: new Date()
      });

      await LogsService.log(docRef, 'sheets.create', {spreadsheetId});
      return docRef;
    }

    return query.docs[0].ref;
  }
}
