import { UserRecord } from 'firebase-functions/lib/providers/auth';
import { pick } from 'lodash';
import { OrganizationUserData, OrganizationUsersData } from '../../../shared/interfaces/organization.interface';
import { OrganizationModel } from '../../../shared/models/organization.model';
import { UserPermission } from '../../../shared/models/user.model';
import { admin } from '../../firebase';

export function generateOrganizationByUser(user: UserRecord): Partial<OrganizationModel> {
  return {
    users: {
      [user.uid]: UserPermission.Owner
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  }
}

export function pluckUsersData(snapshots: admin.firestore.DocumentSnapshot[]) {
  return snapshots.reduce((acc, snapshot) => {
    acc[snapshot.id] = pick(snapshot.data(), ['displayName', 'email', 'photoURL']) as OrganizationUserData;
    return acc;
  }, {} as OrganizationUsersData);
}

