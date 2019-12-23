import {Request, Response} from 'express';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {UsersService} from '../../services/users.service';
import {UserDocument} from '../../../../shared/types/user';
import {OrganizationDocument, OrganizationDocumentConnection} from '../../../../shared/types/organization';

export class OrganizationsController {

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
    const user: UserDocument = req.userSnapshot.data() as UserDocument;
    const organizations = await Promise.all(user.organizations.map(o => o.get()));

    return res.json(organizations.map(snapshot => ({
      ...OrganizationsService.getPublicData(snapshot as unknown as FirebaseFirestore.DocumentSnapshot),
      id: snapshot.ref.id
    })));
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

}
