import {Request, Response} from 'express';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {UsersService} from '../../services/users.service';
import {OrganizationDocument, OrganizationDocumentBilling, OrganizationDocumentConnection} from '../../../../shared/types/organization';
import {admin} from '../../../firebase';
import {subscriptionService} from '../../services/subscriptions/zoho.service';
import {InvitationsService} from '../../services/invitations.service';


export class OrganizationsController {

  private static collection = admin.firestore().collection('organizations');

  /**
   * Invite a user to the organization using their email address
   * @param req
   * @param res
   */
  static async invite(req: Request, res: Response) {
    const organization = req.organizationSnapshot;
    const inviter = req.userSnapshot;
    const role = req.body.role;

    try { // Does the user exist?
      const user = await UsersService.getByEmail(req.body.email);

      if (req.organizationSnapshot.get('users')[user.id]) {
        return res.status(400).send({message: 'user_already_exists'});
      }

      await InvitationsService.inviteNotification(organization, user, role);
    } catch (e) { // If user doesn't exist
      await InvitationsService.createInvitation(organization.id, req.body.email, role);
    } finally {
      await InvitationsService.inviteEmail(organization, inviter, req.body.email);
    }

    return res.sendStatus(204);
  }

  /**
   * List organizations a user belongs to
   * @param req
   * @param res
   */
  static async list(req: Request, res: Response) {
    const query: admin.firestore.Query = OrganizationsController.collection.where(`users.${req.uid}`, '>', '');
    const importsSnapshot = await query.get();

    if (importsSnapshot.empty) {
      return [];
    }

    const docs = importsSnapshot.docs.map(doc => Object.assign(OrganizationsService.getPublicData(doc), {id: doc.id}));
    return res.json(docs.map((d) => ({name: 'New Organization', ...d})));
  }


  /**
   * List accounts in organization of type
   * @param req
   * @param res
   */
  static async listAccounts(req: Request, res: Response) {
    const organization = req.organizationSnapshot.data() as OrganizationDocument;

    let accounts: OrganizationDocumentConnection[] = Array.from(new Map(Object.entries(organization.connections)).values());

    if (req.params.provider) {
      accounts = accounts.filter(a => a.type === req.params.provider);
    }

    return res.json(accounts.map(a => ({
      ...a.data,
      id: a.ref.id
    })));
  }

  /**
   * Manage billing page
   * @param req
   * @param res
   */
  static async manageBilling(req: Request, res: Response) {
    const billing: OrganizationDocumentBilling = req.organizationSnapshot.get('billing');

    const {addons} = await OrganizationsService.getAddonsLimits(billing);


    return res.send({url: await subscriptionService.getManageUrl(billing, req.organizationSnapshot, addons)});
  }

  /**
   * Update spreadsheet last usage
   * @param req
   * @param res
   */
  static async updateUsageSpreadsheet(req: Request, res: Response) {
    const organization = req.organizationSnapshot;
    await OrganizationsService.updateUsageSpreadsheet(organization.id);
    res.status(201).send('');
  }
}
