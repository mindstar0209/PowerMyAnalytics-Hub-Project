import {Request, Response} from 'express';

export class FeedbackController {

  static async create(req: Request, res: Response) {
    // Feedback body thing
    // req.body - JSON content from POST request
    // req.userSnapshot.get('email')


    res.status(200).json(req.userSnapshot.data());
    // res.status(201).send('');
  }
}
