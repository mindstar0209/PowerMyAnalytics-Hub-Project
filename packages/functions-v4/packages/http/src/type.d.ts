// eslint-disable-next-line @typescript-eslint/no-namespace
import {DocumentSnapshot} from '@firebase/firestore-types';
import {OrganizationDocument} from '@pma/shared/lib/types/organization';
import {UserDocument} from '@pma/shared/lib/types/user';
import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

declare namespace Express {
  export interface Request {
    userSnapshot: FirebaseFirestore.DocumentSnapshot<UserDocument>;
    applicationSnapshot: boolean;
    accountSnapshot: FirebaseFirestore.DocumentSnapshot<ProviderAccountDocument>;
    authToken: string;
    authId: import('firebase-admin').auth.DecodedIdToken;
  }

  export interface Response {
    uid: string;
    authToken: any;
    locals: {
      organizationSnapshot: FirebaseFirestore.DocumentSnapshot<OrganizationDocument>;
    };
  }
}
