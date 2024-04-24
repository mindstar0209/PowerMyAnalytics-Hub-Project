import * as express from 'express';
import fetch from 'node-fetch';
import * as crypto from 'crypto';
import {database} from 'firebase-admin';
import {SHARE_A_SALE_API_VERSION} from '../../constants';

const rtdb = database();
const path = '/requests/buffer/shareASale';

export class ShareASaleController {
  static async handleRequest(req: express.Request, res: express.Response) {
    console.log('Share A Sale request received:');
    console.log(req.body);
    const body = req.body;
    const subscriptionId = body.data.subscription.subscription_id;
    const requestTimeStamp = body.created_time;
    const ref = rtdb.ref(path).child(`/${subscriptionId}`);
    const APIToken = process.env.SHARE_A_SALE_AFFILIATE_API_TOKEN;
    const myMerchantID = '29056';
    const APISecretKey = process.env.SHARE_A_SALE_AFFILIATE_API_SECRET_KEY;
    const myTimeStamp = new Date().toUTCString();
    const APIVersion = SHARE_A_SALE_API_VERSION;
    const actionVerb = 'reference';
    const sig = `${APIToken}:${myTimeStamp}:${actionVerb}:${APISecretKey}`;
    const sigHash = crypto.createHash('sha256').update(sig).digest('hex');
    const myHeaders = {
      'x-ShareASale-Date': myTimeStamp,
      'x-ShareASale-Authentication': sigHash,
      'Content-Type': 'application/json',
    };

    const sub_date = new Date(body.data.subscription.created_time);
    sub_date.setTime(sub_date.getTime() + sub_date.getTimezoneOffset() * 60000 - 5 * 3600000); // Converting to America/New_York timezone
    const sub_create_date =
      `${sub_date.getMonth() + 1}`.padStart(2, '0') +
      `/${sub_date.getDate()}`.padStart(2, '0') +
      `/${sub_date.getFullYear()}`;
    const url = `https://api.shareasale.com/w.cfm?merchantId=${myMerchantID}&token=${APIToken}&version=${APIVersion}&action=${actionVerb}&ordernumber=${subscriptionId}&transtype=sale&amount=${body.data.subscription.amount}&tracking=${body.event_id}&date=${sub_create_date}`;

    try {
      await ref.transaction(
        (currentData: any) => {
          if (currentData?.time === requestTimeStamp) {
            return;
          } else {
            return {subscriptionId: subscriptionId, time: requestTimeStamp};
          }
        },
        async (error: any, committed: any) => {
          if (error) {
            console.log(`Transaction failed abnormally, subscriptionId: ${subscriptionId}`, error);
            res.status(500).send('Internal server error');
          } else if (!committed) {
            console.log(`Too many requests for this subscriptionId: ${subscriptionId}}, logged.`);
            res.status(200).send('This request was ignored for being a duplicate.');
            rtdb.ref(path).child(`/logs/${subscriptionId}`).push({
              subscriptionId: subscriptionId,
              time: requestTimeStamp,
              ignored: true,
              eventType: req.body.event_type,
            });
          } else {
            const response = await fetch(url, {
              method: 'GET',
              headers: myHeaders,
            });

            const data = await response.text();

            if (response.ok) {
              res.status(200).send('Request processed successfully');
              console.log('Forwarding request to Share A Sale trigger. url:', url, 'response:', data);
            } else {
              console.error(data);
              res.status(500).send('Error in API call');
            }

            setTimeout(() => {
              ref.remove();
            }, 1500);
          }
        }
      );
    } catch (e) {
      console.log('Error', e);
      res.status(500).send('Server error');
    }
  }
}
