import {Request, Response} from 'express';
import {EmailsService} from '../../services/emails.service';

export class EmailsController {

  static async testEmail(req: Request, res: Response) {
    await EmailsService.sendTest(req.body.templateGroup, req.body.templateName, req.body.language, req.body.email, req.body.isEndToEnd === 'true');
    res.status(201).send('');
  }
}
