import {DataConnector} from './base.connector';
import {BoundingBox, Browser, ElementHandle, launch, Page} from 'puppeteer';
import {wait} from '../../../../shared/utils/wait/wait';
import {admin, defaultBucket, environment, Environment} from '../../firebase';
import * as functions from 'firebase-functions';
import {RuntimeOptions} from 'firebase-functions/lib/function-configuration';
import {NotificationsService} from '../../services/notifications/notifications.service';
import {LogsService} from '../../services/logs/logs.service';
import {File} from '@google-cloud/storage/build/src/file';

class ScreenshotError extends Error {
  constructor(public page: number, public errors: number, public text: string) {
    super('Page ' + page + '; ' + errors + ' Errors');
  }
}

export class DataConnectorTemplateTester {
  pageDim = 1920;
  maxConcurrent = 4; // Tested to not crash anything
  maxRetries = 3;
  atMinute = 0;

  memoryRequired: '2GB' | '4GB' = '2GB';

  style = `
    page-navigation, header-zone, .dataUpdateInfo {display: none;}
    .mainBlock {padding: 0 !important;}
    .scaleSizeHolder {margin-top: 0 !important;}
    .down-scaled {transform: none !important;}
  `;

  constructor(private connector: DataConnector) {
  }

  setMinutes(atMinute: number) {
    this.atMinute = atMinute;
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

  async getPageScreenshot(browser: Browser, i: number, name: string) {
    const page: Page = await this.openTemplate(browser);
    if (i > 0) {
      // Go to other page
      await wait(1000); // Wait for nav to exist
      console.log('Navigating to', i + 1, 'Page');
      await page.$eval(`page-item:nth-of-type(${i + 1})`, nav => (nav.children[0] as any).click());
    }

    console.log('Page', i + 1, 'URL', page.url());
    await page.addStyleTag({content: this.style});


    // Wait until loading is over
    while (true) {
      await wait(1000);
      const isHidden = await page.$eval('mat-progress-bar', loader => loader.hasAttribute('hidden'));
      if (isHidden) {
        break;
      }
    }

    const errorElements = await page.$$('.error');

    const numberOfErrors = errorElements.length;
    if (numberOfErrors > 0) {
      await page.$eval('.wrench-error-icon, .triangle-error-icon', icon => (icon as any).click()); // Click on the error

      // Get error text
      const paragraphs = await page.$$('.apps-script-message-dialog p, .errorDialog p');
      const errorText: string = (await Promise.all(paragraphs.map(async p => this.getInnerText(p)))).join('\n\n');

      await page.close();

      throw new ScreenshotError(i + 1, numberOfErrors, errorText);
    }

    const base64 = await page.screenshot({encoding: 'base64', clip: await this.getReportBBOX(page)});
    const buffer = Buffer.from(base64, 'base64');

    const file = defaultBucket.file(`screenshots/${this.connector.type}/${i + 1}. ${name}.png`);
    await file.save(buffer);

    return page.close();
  }

  async getInnerText(el: ElementHandle) {
    return (await (await el.getProperty('textContent')).jsonValue() as string).trim();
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
    const pagesNames: string[] = await Promise.all(navPages.map(async pageEl => this.getInnerText(pageEl)));

    await template.close();

    console.log(this.connector.type, pagesNames.length, 'Pages', JSON.stringify(pagesNames));

    // Delete existing screenshots that are no longer relevant
    const [files]: File[][] = await defaultBucket.getFiles({directory: `screenshots/${this.connector.type}`});
    await Promise.all(files.map(async file => {
      const split = (file.name.split('/').pop() as string).split('.');
      const number = Number(split[0]);
      split.pop();
      split.shift();
      const title = split.join('.').trim();
      if (number > pagesNames.length || pagesNames[number - 1] !== title) {
        console.log('Deleting', file.name);
        await file.delete();
      }
    }));

    const errorPages: number[] = [];
    const errorMessages: string[] = [];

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
          console.log(e.text);
          if (retires > 0) {
            retires--;
            console.log('Retrying page', i + 1, '.', retires, 'more retry left');
          } else {
            errorPages.push(i + 1);
            errorMessages.push(e.text || 'No Error Text');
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
      await LogsService.log(reference, 'templateError', {
        connector: this.connector.type,
        pages: errorPages,
        messages: errorMessages
      });
    }


    await browser.close();
  }

  exports() {
    const options: RuntimeOptions = {
      timeoutSeconds: 540, // We wait at least 60 seconds after opening the pages for taking the screenshot
      memory: this.memoryRequired // Chrome takes lots of memory
    };

    return functions.runWith(options).pubsub.schedule(this.atMinute + ' * * * *').timeZone('Europe/London').onRun(() => this.test());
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
}
