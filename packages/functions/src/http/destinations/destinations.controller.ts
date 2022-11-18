import {Request, Response} from 'express';
import {DestinationsList} from '../../connectors';

export class DestinationsController {
  /**
   * List all available destinations
   */
  static async list(req: Request, res: Response) {
    res.json(
      DestinationsList.map(c => ({
        type: c.type,
        provider: c.provider.type,
        title: c.title,
        color: c.color,
        logoName: c.logoName,
      }))
    );
  }
}
