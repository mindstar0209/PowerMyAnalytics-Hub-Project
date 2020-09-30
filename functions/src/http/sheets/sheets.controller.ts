import {Request, Response} from 'express';
import {SheetsService} from '../../services/sheets.service';

export class SheetsController {

  static async list(req: Request, res: Response) {
    // Get a list of sheets documents matching the request parameter

    console.log('Sheets list:', req.query);

    let data;
    if (req.query.spreadsheetId) {
      data = await SheetsService.getFromSpreadsheet(req.query.spreadsheetId);
    }
    else if (req.query.refreshTriggerId) {
      data = await SheetsService.getFromTrigger(req.query.refreshTriggerId);
    }
    else if (req.query.connector) {
      data = await SheetsService.getFromConnector(req.query.connector);
    }
    else if (req.query.organizationId) {
      data = await SheetsService.getFromOrganization(req.query.organizationId);
    }
    else if (req.query.apiKey) {
      data = await SheetsService.getFromUser(req.query.apiKey);
    }
    else {
      data = await SheetsService.getAll();
    }

    res.status(200).json(data);
  }

  static async updateUsage(req: Request, res: Response) {
    // Update sheets document, usage info

    console.log('Sheets update usage:', req.params.spreadsheetId, req.body);

    const document = await SheetsService.updateUsage(
      req.params.spreadsheetId,
      req.body.platform,
      req.body.apiKey,
      req.body.organizationId,
      req.body.connectors);

    res.status(200).json(document);
  }

  static async updateTrigger(req: Request, res: Response) {
    // Update sheets document, trigger info

    console.log('Sheets update trigger:', req.params.spreadsheetId, req.body);

    const document = await SheetsService.updateTrigger(
      req.params.spreadsheetId,
      req.body.platform,
      req.body.refreshTriggerId,
      req.body.refreshSchedule,
      req.body.refreshTimezone,
      req.body.refreshApiKey);

    res.status(200).json(document);
  }
}
