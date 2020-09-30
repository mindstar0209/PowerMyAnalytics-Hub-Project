
import {admin} from '../../firebase';
import {EntityNotFoundError} from '../utils/errors/errors';

export class SheetsService {
  static collection = admin.firestore().collection('sheets');

  /**
  Collection 'sheets' contains usage and trigger info for each spreadsheet
    spreadsheetId
    platform
    organizations: [orgId1, orgId2]
    connectors: [conn1, conn2]
    tokens: [apiKey1, apiKey2]
    refreshTriggerId
    refreshSchedule
    refreshTimezone
    refreshApiKey
  */

  /**
   * Get doc ref from spreadsheetId
   */
  static async getDocFromSpreadsheet(spreadsheetId: string) {
    const query = await admin.firestore()
      .collection('sheets')
      .where('spreadsheetId', '==', spreadsheetId)
      .limit(1)
      .get();

    // Create a doc if it does not exist

    if (query.docs.length === 0) {
      console.log('Sheets creating document');
      return SheetsService.collection.doc();
    }

    return query.docs[0].ref;
  }
  
  /**
   * Get all docs
   */
  static async getAll() {
    const query = await admin.firestore()
      .collection('sheets')
      .get();

    if (query.docs.length === 0) {
      throw new EntityNotFoundError('sheets');
    }

    return query.docs;
  }

  /**
   * Get all docs for connector
   */
  static async getFromConnector(connector: string) {
    const query = await admin.firestore()
      .collection('sheets')
      .where('connectors', 'array-contains', connector)
      .get();

    return query.docs;
  }

  /**
   * Get all docs for organizationId
   */
  static async getFromOrganization(organizationId: string) {
    const query = await admin.firestore()
      .collection('sheets')
      .where('organizations', 'array-contains', organizationId)
      .get();

    return query.docs;
  }

  /**
   * Get all docs for user token
   */
  static async getFromUser(apiKey: string) {
    const query = await admin.firestore()
      .collection('sheets')
      .where('tokens', 'array-contains', apiKey)
      .get();

    return query.docs;
  }

  /**
   * Get single doc for spreadsheetId
   */
  static async getFromSpreadsheet(spreadsheetId: string) {
    const query = await admin.firestore()
      .collection('sheets')
      .where('spreadsheetId', '==', spreadsheetId)
      .limit(1)
      .get();

    if (query.docs.length === 0) {
      throw new EntityNotFoundError('sheets');
    }

    return query.docs[0];
  }

  /**
   * Get single doc for refreshTriggerId
   */
  static async getFromTrigger(refreshTriggerId: string) {
    const query = await admin.firestore()
      .collection('sheets')
      .where('refreshTriggerId', '==', refreshTriggerId)
      .limit(1)
      .get();

    if (query.docs.length === 0) {
      throw new EntityNotFoundError('sheets');
    }

    return query.docs[0];
  }

  /**
   * Update sheet usage
   */
  static async updateUsage(
      spreadsheetId: string, platform: string,
      apiKey: string, organizationId: string, connectors: string[]): Promise<any> {
    // Synchronize connectors used, and add to ogranizations and users
    
    const updateFields = {
      'spreadsheetId': spreadsheetId,
      'platform': platform,
      'connectors': connectors
    }

    const docRef = await SheetsService.getDocFromSpreadsheet(spreadsheetId);
    await docRef.set(updateFields, {merge: true});

    await SheetsService.addOrganization(docRef, organizationId);
    await SheetsService.addUser(docRef, apiKey);
    
    return docRef.id;
  }

  /**
   * Update sheet trigger
   */
  static async updateTrigger(
    spreadsheetId: string, platform: string,
    refreshTriggerId: string, refreshSchedule: string, refreshTimezone: string, refreshApiKey: string): Promise<any> {
    // Update trigger info
    
    const updateFields = {
      'spreadsheetId': spreadsheetId,
      'platform': platform,
      'refreshTriggerId': refreshTriggerId,
      'refreshSchedule': refreshSchedule,
      'refreshTimezone': refreshTimezone,
      'refreshApiKey': refreshApiKey
    }

    const docRef = await SheetsService.getDocFromSpreadsheet(spreadsheetId);
    await docRef.set(updateFields, {merge: true});

    return docRef.id;
  }

  /**
   * Delete the doc for spreadsheetId
   */

  static async delete(spreadsheetId: string): Promise<any> {
    const docRef = await SheetsService.getDocFromSpreadsheet(spreadsheetId);
    await docRef.delete();

    return 'deleted';
  }

  /**
   * Add organizations and user tokens to a doc
   */

  static addOrganization(docRef: FirebaseFirestore.DocumentReference, organizationId: string) {
    return docRef.update({
      organizations: admin.firestore.FieldValue.arrayUnion(organizationId)
    });
  }

  static addUser(docRef: FirebaseFirestore.DocumentReference, apiKey: string) {
    return docRef.update({
      tokens: admin.firestore.FieldValue.arrayUnion(apiKey)
    });
  }
}
