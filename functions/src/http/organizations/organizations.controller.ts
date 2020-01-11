import {Request, Response} from 'express';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {UsersService} from '../../services/users.service';
import {OrganizationDocument, OrganizationDocumentBilling, OrganizationDocumentConnection} from '../../../../shared/types/organization';
import {admin} from '../../../firebase';
import {subscriptionService} from '../../services/subscriptions/zoho.service';

export class OrganizationsController {

  private static collection = admin.firestore().collection('organizations');

  /**
   * Invite a user to the organization using their email address
   * @param req
   * @param res
   */
  static async invite(req: Request, res: Response) {
    const user = await UsersService.getByEmail(req.body.email);
    const organization = req.organizationSnapshot;
    const role = req.body.role;

    if (!user) {
      return res.status(404).send({entity: 'user'})
    }

    if (req.organizationSnapshot.get('users')[user.id]) {
      return res.status(400).send({message: 'user_already_exists'});
    }

    await OrganizationsService.inviteMember(organization, user, role);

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
    return res.json(docs);
  }


  /**
   * List accounts in organization of type
   * @param req
   * @param res
   */
  static async listAccounts(req: Request, res: Response) {
    const organization = req.organizationSnapshot.data() as OrganizationDocument;

    const accounts: OrganizationDocumentConnection[] = Array.from(new Map(Object.entries(organization.connections)).values());

    const relevantAccounts = accounts.filter(a => a.type === req.params.provider).map(a => ({
      ...a.data,
      id: a.ref.id
    }));

    return res.json(relevantAccounts);
  }

  /**
   * Manage billing page
   * @param req
   * @param res
   */
  static async manageBilling(req: Request, res: Response) {
    const billing: OrganizationDocumentBilling = req.organizationSnapshot.get('billing');

    return res.send({url: await subscriptionService.getManageUrl(billing, req.organizationSnapshot)});
  }

}
