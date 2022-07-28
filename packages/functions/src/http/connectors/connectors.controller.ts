import {Request, Response} from 'express';
import {ConnectorsList} from '../../connectors';

export class ConnectorsController {

  /**
   * List all available connectors
   */
  static async list(req: Request, res: Response) {
    res.json(ConnectorsList.map(c => ({
      type: c.type,
      apiType: c.dataStudioType,
      provider: c.provider.type,
      subAccountKey: c.configMainKey || null,
      title: c.title,
      color: c.color,
      logoName: c.logoName,
      integrations: {
        dataStudio: 'https://datastudio.google.com/u/0/datasources/create?connectorId=' + c.dataStudioConfig.deploymentId,
        dataStudioTemplate: 'https://datastudio.google.com/u/0/reporting/' + c.dataStudioConfig.templateId,
        googleAnalytics: Boolean(c.googleAnalyticsConfig),
        googleSheets: true
      }
    })));
  }

  /**
   * List a connector's report types
   */
  static async getReportTypes(req: Request, res: Response) {
    if (req.query.connector) {
      const connector = ConnectorsList.find(c => c.type === req.query.connector);
      if (connector) {
        return res.json(connector.reportTypes);
      }
    }
    return res.json([]);
  }
}
