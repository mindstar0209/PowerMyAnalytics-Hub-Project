import {FacebookAdsConnector} from './facebook_ads.connector';
import {FacebookAccount} from './facebook.oauth';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {InitialTask} from '../../background/tasker/tasker';
import {ServerError} from '../../utils/errors/errors';

export class InstagramAdsConnector extends FacebookAdsConnector {
  title = 'Instagram Ads';
  logoName = 'instagram/instagram';
  color = {base: '#E1306C', contrast: 'white'};

  type = 'facebook_instagram_ads';
  dataStudioType = 'facebook_ads';

  dataStudioConfig = {
    appsScriptId: '1r5ok5vl4ETNLgiUNycxwHQkCA9DiwtgxlgKv0i3NYd6ITdbyqFWIr7Rs',
    deploymentId: 'AKfycbzJaJmuL8bo6Zzzcd-dkejJbRE5Tfoz9bk7k4sYlz5ZIaQPeSaktSSn36fT4-io2oU',
    templateId: '1UiOY7SItD0FLppK6GNYDILYAuYQ8lObN'
  };

  async getSingleTask(account: FacebookAccount, dateRange: DateRange, subType: string, query: any): Promise<InitialTask> {
    throw new ServerError('Really shouldn\'t get here, instagram ads shouldn\'t have tasks')
  }

  async queries(account: FacebookAccount): Promise<Dictionary<any[]>> {
    return {};
  }

  async getTasks(timeOffset: number | null, days?: number, subType?: string): Promise<InitialTask[]> {
    return [];
  }

  exports() {
    return {
      template: this.templateTester.exports()
    }
  }
}
