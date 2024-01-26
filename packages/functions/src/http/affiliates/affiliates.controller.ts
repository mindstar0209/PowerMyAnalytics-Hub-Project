import {Request, Response} from 'express';
import fetch from 'node-fetch';

export class AffiliatesController {
  static getClickId = async (req: Request, res: Response) => {
    const affiliateId = req.body.affiliateId;
    // default merchant is pma
    const affiliateUrl = `https://shareasale.com/r.cfm?b=252050&u=${affiliateId}&m=29056&urllink=&afftrack=`;

    try {
      const response = await fetch(affiliateUrl);
      const finalUrl = response.url;

      const parsedUrl = new URL(finalUrl);
      const sscid = parsedUrl.searchParams.get('shrsl_analytics_sscid');

      res.json({sscid});
    } catch (error) {
      res.status(500).json({error: 'Error fetching affiliate link'});
    }
  };
  static newTransaction = async (req: Request, res: Response) => {
    const subscriptionId = req.body.subscriptionId;
    const sscid = req.body.sscid;
    const amount = req.body.amount || 0.0;
    const transtype = req.body.transtype || 'lead';
    const url = `https://www.shareasale.com/sale.cfm?tracking=${subscriptionId}&amount=${amount}&merchantID=29056&transtype=${transtype}&sscid=${sscid}`; // &sscidmode=6 - works without sscidmode but could be affecting 'locking' of leads when they made purchase, so try adding it back in if there are issues
    try {
      const response = await fetch(url);
      res.send(response);
    } catch (error) {
      res.status(500).json({error: 'Error fetching affiliate link'});
    }
  };
}
