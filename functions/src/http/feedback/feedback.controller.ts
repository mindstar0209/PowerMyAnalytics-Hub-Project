import {Request, Response} from 'express';

export class FeedbackController {

  static async createTicket(req: Request, res: Response) {
    // Create ticket in Zoho Desk
  
    const zohoApiEndpointToken = 'https://accounts.zoho.com/oauth/v2/token'; // TODO: Make these environment variables
    const zohoApiEndpointTicket = 'https://desk.zoho.com/api/v1/tickets';
    const zohoOrgId = '685971516';
    const zohoClientID = '1000.G17NCB5S6V7LJGNROC5M20PGAY9HFB';
    const zohoClientSecret = '9852931ba25961d999b3160fae8a26d93ea07c34d4';
    const zohoRefreshToken = '1000.0154e17fdbf05ca2df0cbbfb2f6f996b.9e27c742cfe6b7c66f17de822229e9a1';

    // Get department IDs: curl -H "orgId:685971516" -H "Authorization:Zoho-oauthtoken 1000.0154e17fdbf05ca2df0cbbfb2f6f996b.9e27c742cfe6b7c66f17de822229e9a1" -X GET https://desk.zoho.com/api/v1/departments?isEnabled=true&chatStatus=AVAILABLE 
    // Get agent IDs: curl -H "orgId:685971516" -H "Authorization:Zoho-oauthtoken 1000.0154e17fdbf05ca2df0cbbfb2f6f996b.9e27c742cfe6b7c66f17de822229e9a1" -X GET https://desk.zoho.com/api/v1/agents

    const departmentID = '376603000000006907'; // Support
    const agentID = '376603000009395308'; // brian.diloreto@powermyanalytics.com

    const isTest = req.body.test;
    if (isTest) { console.log('Request.body', req.body); }

    let ticketData = {
      "classification": 'Problem',
      "status": 'Open',
      "channel": req.body.channel, // Addin
      "category": req.body.category, // Addin
      "subCategory": req.body.platform, // 'Sheets' or 'Excel'
      "departmentId": departmentID,
      "assigneeId": agentID,
      "email": '', // PMA user email
      "contact": { 'lastName': '' }, // PMA user displayName
      "subject": req.body.subject,
      "description": req.body.description + '<br/><br/>' + req.body.bugId + '<br/><br/>' + req.body.config,
      "cf" : {
        "Custom ID": req.body.bugId
      }
    };

    // Augment ticket data with PMA user info

    ticketData.email = req.userSnapshot.get('email');
    ticketData.contact = { 'lastName': req.userSnapshot.get('displayName') };
    if (isTest) { console.log('Ticket data', ticketData); }

    // Use refresh token to get new access token
    
    const urlToken = zohoApiEndpointToken + 
      '?refresh_token=' + zohoRefreshToken +
      '&grant_type=refresh_token' +
      '&client_id=' + zohoClientID +
      '&client_secret=' + zohoClientSecret +
      '&redirect_uri=';

    if (isTest) { console.log('Zoho request (token):', urlToken); }
    const requestToken = new Request(urlToken, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

    const responseToken = await fetch(requestToken);
    const jsonToken = await responseToken.json();
    if (isTest) { console.log('jsonToken', jsonToken); }

    // Create ticket using new access token
    
    if (isTest) { console.log('Zoho request (ticket):', zohoApiEndpointTicket); }
    const requestTicket = new Request(zohoApiEndpointTicket, {
        method: 'POST',
        headers: {
          'orgId': zohoOrgId,
          'Authorization': 'Zoho-oauthtoken ' + jsonToken.access_token,
          'Content-Type': 'application/json' },
        body: JSON.stringify(ticketData)
      });

    const responseTicket = await fetch(requestTicket);
    const jsonTicket = await responseTicket.json();
    if (isTest) { console.log('jsonTicket', jsonTicket); }

    // Respond with ticket created

    res.status(200).json(jsonTicket);
  }
}
