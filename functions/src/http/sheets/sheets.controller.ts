import {Request, Response} from 'express';
import {SheetsService} from '../../services/sheets.service';
import {AuthorizationError, NotFoundError} from '../../utils/errors/errors';

export class SheetsController {

  static async list(req: Request, res: Response) {
    // Get a list of sheets documents matching the request parameter

    console.log('Sheets list:', req.query);

    let data;
    if (req.userSnapshot) {
      if (req.query.spreadsheetId) {
        data = await SheetsService.getFromSpreadsheet(req.query.spreadsheetId);
        // TODO: verify this user has access to this spreadsheet.
      } else if (req.organizationSnapshot) {
        data = await SheetsService.getFromOrganization(req.organizationSnapshot.id);
      }
    } else if (req.applicationSnapshot) {
      if (req.query.refreshTriggerId) {
        data = await SheetsService.getFromTrigger(req.query.refreshTriggerId);
      }
    }

    if (!data) {
      throw new NotFoundError('No data found');
    }

    res.json(data);
  }

  static async updateUsage(req: Request, res: Response) {
    // Update sheets document, usage info
    if (!req.organizationSnapshot) {
      throw new AuthorizationError();
    }

    console.log('Sheets update usage:', req.params.spreadsheetId, req.body);

    await SheetsService.updateUsage(
      req.params.spreadsheetId,
      req.body.platform,
      req.body.apiKey,
      req.organizationSnapshot.id,
      req.userSnapshot.id,
      req.body.connectors);

    res.status(201).send('');
  }

  static async updateTrigger(req: Request, res: Response) {
    // Update sheets document, trigger info
    if (!req.organizationSnapshot) {
      throw new AuthorizationError();
    }

    console.log('Sheets update trigger:', req.params.spreadsheetId, req.body);

    await SheetsService.updateTrigger(
      req.params.spreadsheetId,
      req.body.platform,
      req.body.refreshTriggerId,
      req.body.refreshSchedule,
      req.body.refreshTimezone,
      req.body.refreshApiKey);

    res.status(201).send('');
  }
}
