import {Request, Response} from 'express';
import {SheetsService} from '../../services/sheets.service';

export class SheetsController {

  static async list(req: Request, res: Response) {
    // Get a list of sheets documents, or get the specific document for the refreshTriggerId

    console.log('Sheets list():', req.query.refreshTriggerId);
    let data;
    if (req.query.refreshTriggerId) {
      data = await SheetsService.getFromTrigger(req.query.refreshTriggerId);
    }
    else {
      data = await SheetsService.getAll();
    }

    res.status(200).json(data);
  }

  static async getFromSpreadsheet(req: Request, res: Response) {
    // Get sheets document by spreadsheetId

    console.log('Sheets getFromSpreadsheet():', req.params.spreadsheetId);
    const document = await SheetsService.getFromSpreadsheet(req.params.spreadsheetId);
    res.status(200).json(document);
  }

  static async update(req: Request, res: Response) {
    // Create or update a sheets document by spreadsheetId

    console.log('Sheets update():', req.params.spreadsheetId, req.body);
    const document = await SheetsService.update(
      req.params.spreadsheetId,
      req.body.platform,
      req.body.apiKey,
      req.body.organizationId,
      req.body.connectors);

    res.status(200).json(document);
  }
}
