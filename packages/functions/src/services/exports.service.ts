import {admin} from '../firebase';
import {ProviderAccount} from '../../../shared/types/account';

export class ExportsService {

  collection = admin.firestore().collection('exports');

  exportRef(id: string) {
    return this.collection.doc(id);
  }

  async listByDestination(destination: string): Promise<ProviderAccount[]> {
    const snapshot = await this.collection.where('destination', '==', destination).get();

    if (snapshot.empty) {
      return [];
    }

    return snapshot.docs.map(doc => ({id: doc.id, ...doc.data()})) as ProviderAccount[];
  }
}
