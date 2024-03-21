import {Request, Response} from 'express';
import fetch from 'node-fetch';
import {admin} from '../../firebase';

export type AffiliateTransaction = {
  subscriptionId: string;
  affiliateId: string;
  amount?: number;
  type?: string;
};

export class AffiliatesController {
  static readonly getClickId = async (req: Request, res: Response) => {
    const affiliateId = req.query.affiliateId as string;
    if (!affiliateId) {
      return res.status(400).json({error: 'Missing affiliateId parameter'});
    }
    // default merchant is pma
    const affiliateUrl = `https://shareasale.com/r.cfm?b=252050&u=${affiliateId}&m=29056&urllink=&afftrack=`;

    try {
      const response = await fetch(affiliateUrl);
      const finalUrl = response.url;

      const parsedUrl = new URL(finalUrl);
      const sscid = parsedUrl.searchParams.get('shrsl_analytics_sscid');

      return res.json({sscid});
    } catch (error) {
      return res.status(500).json({error: 'Error fetching affiliate link'});
    }
  };

  static async logForOrg(params: AffiliateTransaction) {
    try {
      const type = params.type;
      const affiliateId = params.affiliateId;
      const createdAt = new Date();
      const organizationsCollection = admin.firestore().collection('organizations');
      const snapshot = await organizationsCollection.where('billing.subscriptionId', '==', params.subscriptionId).get();
      const doc = snapshot.docs[0];
      const orgId = doc.id;
      if (snapshot.empty) {
        throw new Error('No organization found for the given subscriptionId');
      }
      await admin
        .firestore()
        .collection('organizations')
        .doc(orgId)
        .set({billing: {affiliates: {createdManuallyFor: {affiliateId, type, createdAt}}}}, {merge: true});
    } catch (error) {
      console.error('Error logging affiliate transaction', error);
    }
  }

  static readonly newTransaction = async (req: Request, res: Response) => {
    const subscriptionId = req.body.subscriptionId;
    const sscid = req.body.sscid;
    const amount = req.body.amount || 0.0;
    const transtype = req.body.transtype || 'lead';
    const affiliateId = req.body.affiliateId || '';
    const url = `https://www.shareasale.com/sale.cfm?tracking=${subscriptionId}&amount=${amount}&merchantID=29056&transtype=${transtype}&sscid=${sscid}&sscidmode=6`;

    try {
      const response = await fetch(url);
      console.log(
        `New manual transaction for: subId: ${subscriptionId} , sscid: ${sscid}, amount: ${amount}, type: ${transtype}`
      );
      res.send(response);
      await this.logForOrg({subscriptionId, affiliateId, amount, type: transtype});
    } catch (error) {
      res.status(500).json({error: 'Error fetching affiliate link'});
    }
  };
}
