import * as express from 'express';
import fetch from 'node-fetch';

const rtdb = require('firebase-admin').database();
const path = '/requests/buffer/shareASale';

export class ShareASaleController {
  static async handleRequest(req: express.Request, res: express.Response) {
    console.log('Share A Sale request received: ');
    console.log(req.body);
    const subscriptionId = req.body.data.subscription.subscription_id;
    const requestTimeStamp = req.body.created_time;
    const shareASaleUrl = 'https://admin.powermyanalytics.com/webhooks/shareasale.php';
    const ref = await rtdb.ref(path).child(`/${subscriptionId}`);

    try {
      await ref.transaction(
        (currentData: any) => {
          if (currentData && currentData.time === requestTimeStamp) {
            return;
          } else {
            return {subscriptionId: subscriptionId, time: requestTimeStamp};
          }
        },
        (error: any, committed: any) => {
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
            fetch(shareASaleUrl, {
              method: 'POST',
              body: req.body,
              headers: {
                'zoho-token': 'hkqbcWvvrpID1vzpkv2P-l5v5s1cgce1TbAfmBLlR',
              },
            });
            res.status(200).send('Request processed successfully');
            console.log('Forwarding request to Share A Sale trigger');
            setTimeout(() => {
              ref.remove();
            }, 1500);
          }
        }
      );
    } catch (e) {
      console.log('error', e);
      console.log('unlocked verified', subscriptionId);
    }
    return;
  }
}
