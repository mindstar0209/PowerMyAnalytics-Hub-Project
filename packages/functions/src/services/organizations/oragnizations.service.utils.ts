import {UserRecord} from 'firebase-functions/lib/providers/auth';
import {OrganizationModel, OrganizationModelConnection} from '@pma/shared/types/organization';
import {UserRole} from '@pma/shared/types/user';
import {OrganizationAccountUsage, OrganizationModel, OrganizationModelConnection} from '../../../../shared/types/organization';
import {UserRole} from '../../../../shared/types/user';

export function generateOrganizationByUser(user: UserRecord): Partial<OrganizationModel> {
  return {
    users: {
      [user.uid]: UserRole.Owner
    },
    connections: {} as Map<string, OrganizationModelConnection>,
    usage: {} as Map<string, Map<string, Map<string, OrganizationAccountUsage>>>,
    createdAt: new Date(),
    updatedAt: new Date()
  };
}
