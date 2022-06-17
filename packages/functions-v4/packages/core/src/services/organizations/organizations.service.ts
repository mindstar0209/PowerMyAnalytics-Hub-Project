import {OrganizationDocument} from '@pma/shared/lib/types/organization';
import {CollectionService} from '../collection/collection.service';

export class OrganizationsService extends CollectionService<OrganizationDocument> {
  constructor() {
    super('organizations');
  }
}
