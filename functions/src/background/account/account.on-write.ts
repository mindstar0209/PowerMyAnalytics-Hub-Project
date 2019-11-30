import * as functions from 'firebase-functions';
import {DocumentSnapshot} from 'firebase-functions/lib/providers/firestore';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {OnWriteDocument} from '../on-write.documennt';
import {OrganizationDocumentConnection} from '../../../../shared/types/organization';
import {ProviderAccountDocument} from '../../connectors/base/account.document';
import * as firebase from 'firebase';

class OnWriteAccount extends OnWriteDocument {
  protected entity = 'Account';

  protected updateFieldsTriggers = [
    {
      description: 'Account Organizations Changed',
      fields: ['organizations'],
      handler: this.onUpdateOrganizations.bind(this)
    }
  ];

  /**
   * When an organization is added to an account
   */
  async onUpdateOrganizations() {
    const after = this.snapshot.after.data() as ProviderAccountDocument;
    const before = this.snapshot.before.data() as ProviderAccountDocument;

    if (!after.organizations || (before.organizations && after.organizations.length < before.organizations.length)) {
      return;
    }

    const organization = after.organizations[after.organizations.length - 1];

    const connection: OrganizationDocumentConnection = {
      ref: this.snapshot.after.ref,
      type: after.type,
      data: {
        displayName: after.name,
        email: after.email,
        photoURL: after.photoURL,
      },
      usage: {},
      createdAt: firebase.firestore.Timestamp.fromDate(new Date())
    };

    console.log(connection);

    return OrganizationsService.addConnection(organization.id, connection);
  }
}

export const onWriteAccount = functions.firestore
  .document('accounts/{id}')
  .onWrite((snap: functions.Change<DocumentSnapshot>, context: functions.EventContext) => new OnWriteAccount().init(snap, context));
