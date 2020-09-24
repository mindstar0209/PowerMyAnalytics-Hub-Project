import {Request, Response} from 'express';
import {SheetsService} from '../../services/sheets.service';

export class SheetsController {

  static async getAll(req: Request, res: Response) {
    // Get all sheets data

    const data = await SheetsService.getAll();
    res.status(200).json(data);
  }

  static async getFromSpreadsheet(req: Request, res: Response) {
    // Get sheets data by SpreadsheetId

    const document = await SheetsService.getFromSpreadsheet(req.query.spreadsheetId);
    res.status(200).json(document);
  }

  static async getFromTrigger(req: Request, res: Response) {
    // Get sheets data by triggerId

    const document = await SheetsService.getFromTrigger(req.query.refreshTriggerId);
    res.status(200).json(document);
  }

  static async update(req: Request, res: Response) {
    // Create/update a sheets document

    console.log('Sheets update:', req.body);

    const document = await SheetsService.update(
      req.body.spreadsheetId,
      req.body.platform,
      req.body.apiKey,
      req.body.connector,
      req.body.organizationId);

    res.status(200).json(document);
  }

  static async delete(req: Request, res: Response) {
    // Delete a sheets document

    console.log('Sheets delete:', req.body);

    const document = await SheetsService.delete(req.body.spreadsheetId);

    res.status(200).json(document);
  }
}
