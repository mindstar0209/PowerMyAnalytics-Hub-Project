import {DataConnector} from './base.connector';
import {BoundingBox, Browser, ElementHandle, launch, Page} from 'puppeteer';
import {wait} from '../../../../shared/utils/wait/wait';
import {admin, defaultBucket, environment, Environment} from '../../../firebase';
import * as functions from 'firebase-functions';
import {RuntimeOptions} from 'firebase-functions/lib/function-configuration';
import {NotificationsService} from '../../services/notifications/notifications.service';
import {LogsService} from '../../services/logs/logs.service';

class ScreenshotError extends Error {
  constructor(public page: number, public errors: number) {
    super('Page ' + page + '; ' + errors + ' Errors');
  }
}

export class DataConnectorTemplateTester {
  pageDim = 1920;
  maxConcurrent = 4; // Tested to not crash anything
  maxRetries = 3;

  style = `
    page-navigation, header-zone, .dataUpdateInfo {display: none;}
    .mainBlock {padding: 0 !important;}
    .scaleSizeHolder {margin-top: 0 !important;}
    .down-scaled {transform: none !important;}
  `;

  constructor(private connector: DataConnector) {
  }

  openBrowser(): Promise<Browser> {
    return launch({
      args: [
        `--window-size=${this.pageDim},${this.pageDim}`,
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--no-first-run',
        '--no-zygote',
        '--single-process', // <- this one doesn't works in Windows
      ]
    });
  }

  async openTemplate(browser: Browser) {
    let page: Page;

    // Navigate to template
    console.log('Opening template', this.connector.title);
    while (true) {
      // Open a new page
      page = await browser.newPage();
      await page.setViewport({width: this.pageDim, height: this.pageDim}); // Must set this for Chrome to figure out the size


      try {
        await page.goto('https://datastudio.google.com/u/0/reporting/' + this.connector.dataStudioConfig.templateId, {
          timeout: 60000
        });
        break;
      } catch (e) {
        if (e.name === 'TimeoutError') {
          console.log('Failed to open page in 1 minute, retrying');
          if (page) {
            await page.close();
          }
        } else {
          throw e;
        }
      }
    }

    return page;
  }

  private async getReportBBOX(page: Page) {
    const mainEl: ElementHandle = await page.$('lego-report') as ElementHandle;
    const bbox = await mainEl.boundingBox() as BoundingBox;

    // Get report's dimensions
    return {
      x: bbox.x,
      y: bbox.y,
      width: Math.min(bbox.width, page.viewport().width),
      height: Math.min(bbox.height, page.viewport().height),
    };
  }

  async getPageScreenshot(browser: Browser, i: number, name: string) {
    const page: Page = await this.openTemplate(browser);
    if (i > 0) {
      // Go to other page
      await wait(1000); // Wait for nav to exist
      console.log('Navigating to', i + 1, 'Page');
      await page.$eval(`page-item:nth-of-type(${i + 1})`, nav => (nav.children[0] as any).click())
    }

    await page.addStyleTag({content: this.style});

    await wait(30000); // Max time for any data studio request
    const numberOfErrors = (await page.$$('.error')).length;
    if (numberOfErrors > 0) {
      await page.close();
      throw new ScreenshotError(i + 1, numberOfErrors);
    }

    const base64 = await page.screenshot({encoding: 'base64', clip: await this.getReportBBOX(page)});
    const buffer = Buffer.from(base64, 'base64');

    const file = defaultBucket.file(`screenshots/${this.connector.type}/${i + 1}. ${name}.png`);
    await file.save(buffer);

    return page.close();
  }

  async test() {
    if (environment === Environment.staging) {
      console.warn('Skipping in staging environment');
      return;
    }

    const systemNotificationUsersSnapshot = await admin.database().ref().child('systemNotifications').once('value');
    const systemNotificationUsers: string[] = systemNotificationUsersSnapshot.exists() ? systemNotificationUsersSnapshot.val() : [];

    const browser = await this.openBrowser();
    const template = await this.openTemplate(browser);

    // Get available pages
    await wait(1000); // Wait for nav to exist
    const navPages = await template.$$('.page-name'); // Get a list of all pages
    const pagesNames: string[] = await Promise.all(navPages.map(async pageEl => (await (await pageEl.getProperty('textContent')).jsonValue() as string).trim()));

    await template.close();

    console.log(this.connector.type, pagesNames.length, 'Pages', JSON.stringify(pagesNames));

    // TODO make sure to empty the directory

    const errorPages: number[] = [];

    const pageIndexes: number[] = navPages.map((pageEl, i) => i);

    const pageScreenshot = async () => {
      if (pageIndexes.length === 0) {
        return;
      }
      const i: number = pageIndexes.shift() as number;
      console.log('Getting page', i + 1);

      let retires = this.maxRetries;
      while (true) {
        try {
          await this.getPageScreenshot(browser, i, pagesNames[i]);
          break;
        } catch (e) {
          console.log(e.message);
          if (retires > 0) {
            retires--;
            console.log('Retrying page', i + 1, '.', retires, 'more retry left');
          } else {
            errorPages.push(i + 1);
            await NotificationsService.notifyTemplateError(systemNotificationUsers, this.connector.title, this.connector.type, i + 1, e.errors);
            break;
          }
        }
      }

      await pageScreenshot();
    };

    // Bring up tabs up to max concurrency
    await Promise.all(new Array(this.maxConcurrent).fill(null).map(() => pageScreenshot()));

    // Update current status in RTDB
    await admin.database().ref().child('templateStatus').child(this.connector.type).set(errorPages.length === 0 ? Date.now() : false);
    // Update Log with error
    if (errorPages.length > 0) {
      const reference = admin.firestore().collection('connectors').doc(this.connector.type);
      await LogsService.log(reference, 'templateError', {connector: this.connector.type, pages: errorPages});
    }


    await browser.close();
  }

  exports() {
    const options: RuntimeOptions = {
      timeoutSeconds: 540, // We wait at least 60 seconds after opening the pages for taking the screenshot
      memory: '2GB' // Chrome takes lots of memory
    };

    return functions.runWith(options).pubsub.schedule('0 * * * *').timeZone('Europe/London').onRun(() => this.test())
  }
}
