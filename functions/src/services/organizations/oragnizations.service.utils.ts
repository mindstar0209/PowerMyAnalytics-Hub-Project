import {UserRecord} from 'firebase-functions/lib/providers/auth';
import {OrganizationModel, OrganizationModelConnection} from '../../../../shared/types/organization';
import {UserRole} from '../../../../shared/types/user';

export function generateOrganizationByUser(user: UserRecord): Partial<OrganizationModel> {
  return {
    users: {
      [user.uid]: UserRole.Owner
    },
    connections: {} as Map<string, OrganizationModelConnection>,
    usage: {},
    createdAt: new Date(),
    updatedAt: new Date()
  };
}
