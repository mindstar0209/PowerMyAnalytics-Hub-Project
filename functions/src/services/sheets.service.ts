
import {admin} from '../../firebase';
import {EntityNotFoundError} from '../utils/errors/errors';

export class SheetsService {
  static collection = admin.firestore().collection('sheets');

  /**
   * Get doc by id
   */
  static sheetsRef(docId: string) {
    return SheetsService.collection.doc(docId);
  }

  /**
   * Get docs by ids
   */
  static getByIds(docIds: string[]): Promise<admin.firestore.DocumentSnapshot[]> {
    return Promise.all(
      docIds.map(docId => SheetsService.sheetsRef(docId).get())
    )
  }

  /**
   * Get doc ref from spreadsheetId
   */
  static async getDocFromSpreadsheet(spreadsheetId: string) {
    const query = await admin.firestore()
      .collection('sheets')
      .where('spreadsheetId', '==', spreadsheetId)
      .limit(1)
      .get();

    if (query.docs.length === 0) {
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
   * Get doc from spreadsheetId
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
   * Get doc from refreshTriggerId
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
   * Update or create a doc
   */
  static async update(spreadsheetId: string, platform: string, apiKey: string, organizationId: string, connectors: string[]): Promise<any> {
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
   * Delete a doc
   */

  static async delete(spreadsheetId: string): Promise<any> {
    const docRef = await SheetsService.getDocFromSpreadsheet(spreadsheetId);
    await docRef.delete();

    return 'deleted';
  }

  /**
   * Add organizations and users to a doc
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
