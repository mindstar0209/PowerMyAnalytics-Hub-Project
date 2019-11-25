import { Request, Response } from 'express';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import { UsersService } from '../../services/users.service';

export class OrganizationsController {

  /**
   * TODO docs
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

}
