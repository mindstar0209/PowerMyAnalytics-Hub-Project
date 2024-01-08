import {Request, Response} from 'express';
import {ConnectorsList} from '../../connectors';

export class ConnectorsController {
  /**
   * return adjusted connector list
   */
  private static connectorsList() {
    return ConnectorsList.map(c => ({
      type: c.type,
      apiType: c.dataStudioType,
      provider: c.provider.type,
      subAccountKey: c.configMainKey || null,
      title: c.title,
      color: c.color,
      logoName: c.logoName,
      integrations: {
        dataStudio:
          'https://datastudio.google.com/u/0/datasources/create?connectorId=' + c.dataStudioConfig.deploymentId,
        dataStudioTemplate: 'https://datastudio.google.com/u/0/reporting/' + c.dataStudioConfig.templateId,
        googleAnalytics: Boolean(c.googleAnalyticsConfig),
        googleSheets: true,
      },
      isV4Migrated: c.isV4Migrated,
      dateColumn: c.dateColumn,
    }));
  }

  /**
   * List all available connectors
   */
  static async list(req: Request, res: Response) {
    res.json(ConnectorsController.connectorsList());
  }

  /**
   * List a connector's report types, excluding those not applicable for manual backfill
   */
  static async getReportTypes(req: Request, res: Response) {
    if (req.query.connector) {
      const connector = ConnectorsList.find(c => c.type === req.query.connector);
      if (connector) {
        const reportTypesBackill = connector.reportTypes.filter(t => !connector.manualBackfillIgnoreTypes.has(t));
        return res.json(reportTypesBackill);
      }
    }
    return res.json([]);
  }

  /**
   * Return metadata for specific connector
   */
  static async getConnectorMetadata(req: Request, res: Response) {
    if (req.query.connector) {
      const connectorMetada = ConnectorsController.connectorsList().filter(
        (c: any) => c.type === req.query.connector
      )[0];
      console.log(connectorMetada);
      return res.json(connectorMetada);
    }
    return res.json([]);
  }
}
