import {admin} from '../firebase';
import {AdminDocumentReference} from '../../../shared/types/document-reference';
import {ExportDocument} from '../../../shared/types/exports';

export class ExportsService {

  collection = admin.firestore().collection('exports');

  exportRef(id: string) {
    return this.collection.doc(id);
  }

  async listByDestination(destination: string): Promise<ExportDocument[]> {
    const snapshot = await this.collection.where('destination', '==', destination).get();

    if (snapshot.empty) {
      return [];
    }

    return snapshot.docs.map(doc => ({id: doc.id, ...doc.data()})) as ExportDocument[];
  }

  async getReportGroup(groupId: string): Promise<AdminDocumentReference[]> {
    const reportsSnapshot = await admin.firestore().collection('reports')
      .where('groupId', '==', groupId)
      .get();
   
    if (reportsSnapshot.empty) {
      return [];
    }

    return reportsSnapshot.docs.map(d => d.ref);
  }
}
