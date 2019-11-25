import {Request, Response} from 'express';
import {ConnectorsList} from '../../connectors';

export class ConnectorsController {

  /**
   * List all available connectors
   */
  static async list(req: Request, res: Response) {
    res.json(ConnectorsList.map(c => ({
      id: c.type,
      title: c.title,
      color: c.color,
      integrations: {
        dataStudio: true,
        googleAnalytics: Boolean(c.googleAnalyticsConfig),
        googleSheets: true
      }
    })));
  }
}
