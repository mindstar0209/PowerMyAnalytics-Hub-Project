import {Request, Response} from 'express';
import {zohoDeskConfig} from '../../config/zoho';
import fetch from 'node-fetch';

export class FeedbackController {
  private static accessToken = '';
  private static accessTokenExpiry = 0;

  static async createTicket(req: Request, res: Response) {
    // Create ticket in Zoho Desk

    // Get department IDs: curl -H "orgId:685971516" -H "Authorization:Zoho-oauthtoken 1000.a56265e2f134c11271b5c2cdf9bad3d2.a36c338c20c46ed101809069a464a39c" -X GET https://desk.zoho.com/api/v1/departments?isEnabled=true&chatStatus=AVAILABLE
    // Get agent IDs: curl -H "orgId:685971516" -H "Authorization:Zoho-oauthtoken 1000.a56265e2f134c11271b5c2cdf9bad3d2.a36c338c20c46ed101809069a464a39c" -X GET https://desk.zoho.com/api/v1/agents

    const departmentID = '376603000000006907'; // Support
    //const agentID = '376603000009395308'; // brian.diloreto@powermyanalytics.com
    const agentID = '376603000011426206'; // matthew.kretman@powermyanalytics.com

    const ticketData = {
      classification: 'Problem',
      status: 'Open',
      channel: 'Web', // req.body.channel
      category: 'Technical', // req.body.category
      subCategory: '-None-',
      departmentId: departmentID,
      assigneeId: agentID,
      email: req.userSnapshot.get('email'),
      contact: {lastName: req.userSnapshot.get('displayName')},
      subject: req.body.subject,
      description:
        req.body.description +
        '<br/><br/>' +
        req.body.linkSpreadsheet +
        '<br/><br/>' +
        req.body.config +
        '<br/><br/>' +
        req.body.bugId,
      cf: {
        'Custom ID': req.body.bugId,
        cf_data_destination: req.body.platform, // 'Google Sheets' or 'Microsoft Excel'
      },
    };

    console.log('Zoho request body', req.body);
    console.log('Zoho ticket data:', ticketData);

    // Get access token and create ticket

    const accessToken = await FeedbackController.getAccessToken();
    const responseTicket = await fetch(zohoDeskConfig.apiEndpointTicket, {
      method: 'POST',
      headers: {
        orgId: zohoDeskConfig.organizationId,
        Authorization: 'Zoho-oauthtoken ' + accessToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(ticketData),
    });
    const jsonTicket = await responseTicket.json();
    console.log('Zoho ticket created', jsonTicket);

    // Respond with ticket created

    res.status(200).json(jsonTicket);
  }

  static async getAccessToken() {
    // Use refresh token to get new access token if expired

    if (Date.now() > this.accessTokenExpiry) {
      const urlToken =
        zohoDeskConfig.apiEndpointToken +
        '?refresh_token=' +
        zohoDeskConfig.refreshToken +
        '&grant_type=refresh_token' +
        '&client_id=' +
        zohoDeskConfig.clientID +
        '&client_secret=' +
        zohoDeskConfig.clientSecret +
        '&redirect_uri=';

      const responseToken = await fetch(urlToken, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
      });
      const jsonToken = await responseToken.json();
      console.log('Zoho access token request:', urlToken);

      // Set new token and token expiry

      this.accessToken = jsonToken.access_token;
      this.accessTokenExpiry = Date.now() + jsonToken.expires_in * 1000;
    }

    console.log('Zoho access token:', this.accessToken);
    console.log('Zoho access token expiry:', this.accessTokenExpiry);

    return this.accessToken;
  }

  static async createSurveyResponse(req: Request, res: Response) {
    console.log('Zoho exit survey received');
    const urlExitSurvey =
      'https://forms.zohopublic.com/powermyanalytics/form/CustomerExitSurvey1/formperma/rG5vC98sC83SMwtGnCosP9gN597smkorDeGiQYPJRig/records';
    const urlPauseSurvey =
      'https://forms.zohopublic.com/powermyanalytics/form/CustomerPauseSurvey/formperma/op2F6tHT3aRA0mItH0Tjc2rHycVsqdKQmtltV31xoWE/records';
    const url =
      req.body.surveyType === 'exitSurvey'
        ? urlExitSurvey
        : req.body.surveyType === 'pauseSurvey'
        ? urlPauseSurvey
        : '';
    if (!url) {
      res.set('message', 'Invalid survey type');
      res.status(205).json('Invalid survey type');
      return;
    }
    const message = req.body.data;
    req.body.data['REFERRER_NAME'] = `PMA's Hub`;
    console.log('Zoho exit survey sending message', message);
    await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    })
      .then(response => response.json())
      .catch(error => console.error('Error:', error));
    res.status(201).json('Survey reported with success');
  }
}
