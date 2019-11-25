import { Request, Response } from 'express';
import { OrganizationsService } from '../../services/organizations.service';
import { UsersService } from '../../services/users.service';

export class OrganizationsController {

  /**
   * TODO docs
   * @param req
   * @param res
   */
  static async invite(req: Request, res: Response) {
    const user = await UsersService.getByEmail(req.body.email);

    if (!user) {
      return res.sendStatus(404).send({entity: 'user'})
    }

    await OrganizationsService.invite(user, req.organizationSnapshot);

    return res.sendStatus(200);
  }

}
