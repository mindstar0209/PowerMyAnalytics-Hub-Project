import {Request, Response} from 'express';
import {ConnectorsList} from '../../connectors';

export class ConnectorsController {

  /**
   * List all available connectors
   */
  static async list(req: Request, res: Response) {
    res.json(ConnectorsList.map(c => ({
      type: c.type,
      provider: c.provider.type,
      title: c.title,
      color: c.color,
      logoName: c.logoName,
      integrations: {
        dataStudio: 'https://datastudio.google.com/u/0/datasources/create?connectorId=' + c.dataStudioConfigs[0].deploymentId, // TODO handle FacebookAds array (or not)
        googleAnalytics: Boolean(c.googleAnalyticsConfig),
        googleSheets: true
      }
    })));
  }
}
