import {Request, Response} from 'express';
import {SheetsService} from '../../services/sheets.service';
import {AuthorizationError, NotFoundError} from '../../utils/errors/errors';
import {OrganizationDocument} from '../../../../shared/types/organization';
import {admin} from '../../firebase';

export class SheetsController {
  static async list(req: Request, res: Response) {
    // Get either a single 'sheets' document (given a spreadsheetId or a refreshTriggerId), or get a list of documents for the user's organization

    console.log('Sheets list:', req.query);

    let data;
    if (req.userSnapshot) {
      // Request was authorized with user auth

      const spreadSheetId = req.query.spreadsheetId as string;
      if (spreadSheetId) {
        // Get the single sheets document for the spreadsheetId, requiring that this user in in the array of users
        data = await SheetsService.getFromSpreadsheet(spreadSheetId, req.userSnapshot.id);
      } else if (req.organizationSnapshot) {
        // Get a list of sheets documents for the user's organization

        data = await SheetsService.getFromOrganization(req.organizationSnapshot.id);
      }
    } else if (req.applicationSnapshot) {
      // Request was authorized with client secret

      const refreshTriggerId = req.query.refreshTriggerId as string;
      if (refreshTriggerId) {
        if (refreshTriggerId === 'checkStatus') {
          // Get a list of active Google Sheets documents
          data = await SheetsService.getListCheckStatus();
        } else {
          // Get the single sheets document for the refreshTriggerId
          data = await SheetsService.getFromTrigger(refreshTriggerId);
        }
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

    console.log('Sheets updateUsage:', req.params.spreadsheetId, req.body);

    await SheetsService.updateUsage(
      req.body.updateType,
      req.body.platform,
      req.params.spreadsheetId,
      req.body.spreadsheetName,
      req.body.spreadsheetOwner,
      req.body.spreadsheetEditors,
      req.body.apiKey,
      req.organizationSnapshot.id,
      req.userSnapshot.id,
      req.body.connectors,
      req.body.status,
      req.body.templateId
    );

    res.status(201).send('');
  }

  static async updateTrigger(req: Request, res: Response) {
    // Update sheets document, trigger info

    if (!req.organizationSnapshot) {
      throw new AuthorizationError();
    }

    console.log('Sheets updateTrigger:', req.params.spreadsheetId, req.body);

    await SheetsService.updateTrigger(
      req.params.spreadsheetId,
      req.body.platform,
      req.body.refreshTriggerId,
      req.body.refreshSchedule,
      req.body.refreshTimezone,
      req.body.refreshApiKey,
      req.body.email || {}
    );

    res.status(201).send('');
  }

  static async organizationTracking(req: Request, res: Response) {
    // Get GA tracking info

    const organization = req.organizationSnapshot.data() as OrganizationDocument;

    const tracking = {
      subscriptionId: organization.billing.subscriptionId,
      initialClientId:
        organization.trackers && organization.trackers.ga ? organization.trackers.ga.initialClientId || null : null,
      latestClientId:
        organization.trackers && organization.trackers.ga ? organization.trackers.ga.latestClientId || null : null,
    };

    return res.json(tracking);
  }

  static async getTemplates(req: Request, res: Response) {
    let data;

    if (req.userSnapshot) {
      // Request was authorized with user auth
      data = await SheetsService.getTemplates();
    }

    if (!data) {
      throw new NotFoundError('No data found');
    }

    res.json(data);
  }

  static async getFilters(req: Request, res: Response) {
    // Get filters for the user's organizations
    if (!req.userSnapshot) {
      return res.json([]);
    }

    const query: admin.firestore.Query = admin
      .firestore()
      .collection('organizations')
      .where(`users.${req.uid}`, '>', '');
    const orgsSnapshot = await query.get();
    const organizationIds = orgsSnapshot.docs.map(doc => doc.id);

    const data = await SheetsService.getFilters(organizationIds);
    return res.json(data);
  }

  static async updateFilter(req: Request, res: Response) {
    if (!req.organizationSnapshot) {
      throw new AuthorizationError();
    }

    const reportFilterIdUpdated = await SheetsService.updateFilter(
      req.organizationSnapshot.id,
      req.body.connector,
      req.body.filterName,
      req.body.filterJson
    );

    res.json({reportFilterIdUpdated});
  }

  static async deleteFilter(req: Request, res: Response) {
    if (!req.organizationSnapshot) {
      throw new AuthorizationError();
    }

    await SheetsService.deleteFilter(req.organizationSnapshot.id, req.params.id);
    res.status(200).send('');
  }
}
