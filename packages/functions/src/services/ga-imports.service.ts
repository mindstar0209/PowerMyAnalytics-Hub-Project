import {admin} from '../firebase';
import {GoogleAnalyticsImportDocument} from '@pma/shared/types/import';
import {LogsService} from '../../../functions-v4/packages/core/src/services/logs/logs.service';

export class GaImportsService {

  private static collection = admin.firestore().collection('gaImports');

  /**
   * Get account reference by id
   */
  static importRef(id: string) {
    return GaImportsService.collection.doc(id);
  }

  /**
   * Update an account by its id
   */
  static async update(id: string, account: any): Promise<any> {
    return GaImportsService.importRef(id).update(account);
  }

  /**
   * List all imports by time offset
   */
  static async listByOffset(timeOffset: number | null): Promise<GoogleAnalyticsImportDocument[]> {
    let query: admin.firestore.Query = GaImportsService.collection;
    if (timeOffset !== null) {
      query = query.where('settings.timeOffset', '==', timeOffset);
    }

    const importsSnapshot = await query.get();

    if (importsSnapshot.empty) {
      return [];
    }

    return importsSnapshot.docs.map(doc => Object.assign(doc.data(), {id: doc.id})) as GoogleAnalyticsImportDocument[];
  }

  /**
   * Log new import creation
   */
  static async logCreation(ref: FirebaseFirestore.DocumentReference) {
    return LogsService.log(ref, 'gaImport.created');
  }
}
