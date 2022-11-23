import {FacebookAdsConnector} from './facebook_ads.connector';
import {FacebookAccount} from './facebook.oauth';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {InitialTask} from '../../background/tasker/tasker';
import {ServerError} from '../../utils/errors/errors';
import * as functions from 'firebase-functions';
import * as express from 'express';
import * as cors from 'cors';
import {errorMiddleware} from '../../http/middlewares/error.middleware';

export class InstagramAdsConnector extends FacebookAdsConnector {
  title = 'Instagram Ads';
  wwwConnectorId = 'instagram-ads';

  logoName = 'instagram/instagram';
  color = {base: '#E1306C', contrast: 'white', iconColors: ['#515BD4', '#8134AF', '#DD2A7B', '#FEDA77', '#F58529']};

  type = 'facebook_instagram_ads';
  dataStudioType = 'facebook_ads';

  dataStudioConfig = {
    sourceNames: ['FACEBOOK_ADS'],
    appsScriptId: '1r5ok5vl4ETNLgiUNycxwHQkCA9DiwtgxlgKv0i3NYd6ITdbyqFWIr7Rs',
    deploymentId: 'AKfycbzJaJmuL8bo6Zzzcd-dkejJbRE5Tfoz9bk7k4sYlz5ZIaQPeSaktSSn36fT4-io2oU',
    templateId: '742e7a47-3914-45d5-953d-5004d397a3e0',
  };

  googleAnalyticsConfig = undefined;

  getSingleTask(account: FacebookAccount, dateRange: DateRange<string>, subType: string, query: any): any {
    throw new ServerError("Really shouldn't get here, instagram ads shouldn't have tasks");
  }

  queries(account: FacebookAccount): Dictionary<any[]> {
    return {};
  }

  async getTasks(
    timeOffset: number | null,
    organizations: Set<string>,
    days?: number,
    from?: string,
    subType?: string,
    refId?: string,
    isUsage?: boolean
  ): Promise<InitialTask[]> {
    return [];
  }

  redirectExpress(endpointName: string) {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.get('/', (req, res) => {
      const baseUrl = 'https://us-central1-power-my-analytics.cloudfunctions.net/connectors-facebook-ads';

      res.redirect(`${baseUrl}-${endpointName}?${new URLSearchParams(req.query as any)}`);
    });
    app.use(errorMiddleware); // Handle errors
    return functions.https.onRequest(app);
  }

  exports(runTimeOpts: functions.RuntimeOptions) {
    return {
      config: this.redirectExpress('config'),
      schema: this.redirectExpress('schema'),
      report: this.redirectExpress('report'),
      template: this.templateTester.exports(runTimeOpts),
    };
  }
}
