import {Request, Response} from 'express';
import {ConnectorsList, ProvidersList} from '../../connectors';

export class ProvidersController {
  /**
   * List all available providers
   */
  static async list(req: Request, res: Response) {
    res.json(
      ProvidersList.map(p => ({
        type: p.type,
        title: p.title,
        color: p.color,
        logoName: p.logoName,
        oAuthType: p.oAuthType,
        connectors: ConnectorsList.filter(c => p.type === c.provider.type).map(c => c.type),
      }))
    );
  }
}
