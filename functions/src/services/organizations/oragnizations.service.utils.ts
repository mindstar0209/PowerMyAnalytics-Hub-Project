import {UserRecord} from 'firebase-functions/lib/providers/auth';
import {UserRole} from '../../../../shared/interfaces/user.interface';
import {OrganizationModel} from '../../../../shared/models/organization.model';

export function generateOrganizationByUser(user: UserRecord): Partial<OrganizationModel> {
  return {
    users: {
      [user.uid]: UserRole.Owner
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  }
}
