import {Request, Response} from 'express';
import {ConnectorsList, ProvidersList} from '../../connectors';

export class ConnectorsController {

  /**
   * List all available connectors
   */
  static async listConnectors(req: Request, res: Response) {
    res.json(ConnectorsList.map(c => ({
      id: c.id,
      title: c.title,
      color: c.color,
      integrations: {
        dataStudio: true,
        googleAnalytics: Boolean(c.googleAnalyticsConfig),
        googleSheets: true
      }
    })));
  }

  /**
   * List all available providers
   */
  static async listProviders(req: Request, res: Response) {
    res.json(ProvidersList.map(p => ({
      id: p.id,
      title: p.title,
      color: p.color,
      connectors: ConnectorsList.filter(c => p.id === c.provider.id).map(c => c.id)
    })));
  }

}

// TODO     const cors = corsModule({origin: true});
