import {Request, Response} from 'express';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {UsersService} from '../../services/users.service';
import {OrganizationDocument, OrganizationDocumentBilling, OrganizationDocumentConnection, OrganizationModel} from '../../../../shared/types/organization';
import {admin} from '../../firebase';
import {subscriptionService, ZohoSubscriptionsService} from '../../services/subscriptions/zoho.service';
import {InvitationsService} from '../../services/invitations.service';
import {BadRequestError} from '../../utils/errors/errors';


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

    const docs = importsSnapshot.docs.map(doc => ({id: doc.id, ...doc.data()} as OrganizationModel))
      .sort((org1, org2) => ZohoSubscriptionsService.isActive(org1.billing.status) > ZohoSubscriptionsService.isActive(org2.billing.status) && org1.name > org2.name ? -1 : 1);

    const publicDocs = docs.map(doc => ({
      id: doc.id,
      // @ts-ignore
      name: 'New Organization',
      ...OrganizationsService.getPublicData(doc)
    }));
    return res.json(publicDocs);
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
   * Get integration status (called from Sheets)
   */
  static async getIntegrationStatus(req: Request, res: Response) {
    const organization = req.organizationSnapshot.data() as OrganizationDocument;
    
    if (organization.integrations && Object.keys(organization.integrations).indexOf(req.params.integrationType) > -1) {
      res.json(organization.integrations[req.params.integrationType].status as string);
    }

    throw new BadRequestError('Organization does not have this integration');
  }
}
