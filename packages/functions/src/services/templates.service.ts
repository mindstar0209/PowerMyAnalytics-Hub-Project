import {admin} from '../firebase';
import {EntityNotFoundError} from '../utils/errors/errors';
import {TemplateModel} from '../../../shared/types/template';

export class TemplatesService {
  /**
   Collection 'templates' contains templates for Data Studio and Google Sheets
   */
  static collection = admin.firestore().collection('templates');

  /**
   * Get all active templates
   */
  static async listActive(): Promise<TemplateModel[]> {
    const query = await TemplatesService.collection
      .where('status', '==', 'active')
      .get();

    if (query.docs.length === 0) {
      throw new EntityNotFoundError('templates');
    }

    return query.docs.map(doc => {
      return { id: doc.id, ...doc.data() } as TemplateModel;
    });
  }
}
