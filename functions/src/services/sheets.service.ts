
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

    return SheetsService.sheetsRef(query.docs[0].id);
  }

  /**
   * Get all doc data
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
   * Get doc data from spreadsheetId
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
   * Get doc data from triggerId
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
   * Update a doc, or create it
   */
  static async update(spreadsheetId: string, platform: string, apiKey: string, connector: string, organizationId: string): Promise<any> {
    const updateFields = {
      'spreadsheetId': spreadsheetId,
      'platform': platform
    }

    const docRef = await SheetsService.getDocFromSpreadsheet(spreadsheetId);
    await docRef.set(updateFields, {merge: true});

    await SheetsService.addUser(docRef, apiKey);
    await SheetsService.addConnector(docRef, connector);
    await SheetsService.addOrganization(docRef, organizationId);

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

  // User tokens array

  static addUser(docRef: FirebaseFirestore.DocumentReference, apiKey: string) {
    return docRef.update({
      tokens: admin.firestore.FieldValue.arrayUnion(apiKey)
    });
  }

  static removeUser(docRef: FirebaseFirestore.DocumentReference, apiKey: string) {
    return docRef.update({
      tokens: admin.firestore.FieldValue.arrayRemove(apiKey)
    });
  }

  // Connectors array

  static addConnector(docRef: FirebaseFirestore.DocumentReference, connector: string) {
    return docRef.update({
      connectors: admin.firestore.FieldValue.arrayUnion(connector)
    });
  }

  static removeConnector(docRef: FirebaseFirestore.DocumentReference, connector: string) {
    return docRef.update({
      connectors: admin.firestore.FieldValue.arrayRemove(connector)
    });
  }

  // Organizations array

  static addOrganization(docRef: FirebaseFirestore.DocumentReference, organizationId: string) {
    return docRef.update({
      organizations: admin.firestore.FieldValue.arrayUnion(organizationId)
    });
  }

  static removeOrganization(docRef: FirebaseFirestore.DocumentReference, organizationId: string) {
    return docRef.update({
      organizations: admin.firestore.FieldValue.arrayRemove(organizationId)
    });
  }
}
