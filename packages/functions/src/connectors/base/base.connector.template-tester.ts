import {DataConnector} from './base.connector';
import {BoundingBox, Browser, ElementHandle, JSHandle, Page, Viewport} from 'puppeteer';
import {wait} from '../../../../shared/utils/wait/wait';
import {admin, defaultBucket, environment, Environment} from '../../firebase';
import * as functions from 'firebase-functions';
import {RuntimeOptions} from 'firebase-functions/lib/function-configuration';
import {LogsService} from '../../services/logs/logs.service';
import {File} from '@google-cloud/storage/build/src/file';
import {notificationsService} from '../../services';
import {TemplateModel} from '../../../../shared/types/template';

const puppeteer = require('puppeteer'); // Must be imported this way, otherwise `launch` does not work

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
    report-navigation-drawer, header-zone, .dataUpdateInfo {display: none;}
    .mainBlock {padding: 0 !important; padding-left: 0 !important;}
    .scaleSizeHolder {margin-top: 0 !important;}
    .down-scaled {transform: none !important;}
  `;

  linkDataStudio = 'https://datastudio.google.com/u/0/reporting/';
  linkGoogleSheets = 'https://docs.google.com/spreadsheets/d/';
  linkGoogleSheetsSuffix = '/edit?usp=sharing';
  linkGoogleSheetsSuffixPage = '/edit#gid=';

  constructor(private connector: DataConnector, private templateModel?: TemplateModel) {}

  setMinutes(atMinute: number) {
    this.atMinute = atMinute;
  }

  openBrowser(): Promise<Browser> {
    console.log('Open Browser');

    // Using `puppeteer.launch` is mandatory for it to work in Cloud Functions
    // https://stackoverflow.com/questions/69494700/puppeteer-launcher-error-results-with-undefined
    return puppeteer.launch({
      headless: true,
      args: [
        `--window-size=${this.pageDim},${this.pageDim}`,
        '--lang=en-US,en', // set browser language
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--no-first-run',
        '--no-zygote',
        '--single-process', // <- this one doesn't works in Windows
      ],
    });
  }

  async openTemplate(browser: Browser) {
    let page: Page;

    // Navigate to template
    let templateTitle;
    let templateUrl;

    if (this.templateModel) {
      // Use template information from database
      templateTitle = this.templateModel.title;
      templateUrl =
        this.templateModel.platform === 'dataStudio' || this.templateModel.platform === 'sheetsDataStudio'
          ? this.linkDataStudio + this.templateModel.templateId
          : this.linkGoogleSheets + this.templateModel.spreadsheetId + this.linkGoogleSheetsSuffix;
    } else {
      // Use template information hard-coded in connector
      templateTitle = this.connector.title;
      templateUrl = this.linkDataStudio + this.connector.dataStudioConfig.templateId;
    }

    console.log('Opening template', templateTitle, templateUrl);

    while (true) {
      // Open a new page
      page = await browser.newPage();
      await page.setExtraHTTPHeaders({'Accept-Language': 'en'}); // set page language
      await page.setViewport({width: this.pageDim, height: this.pageDim}); // Must set this for Chrome to figure out the size

      try {
        await page.goto(templateUrl, {
          timeout: 60000,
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

  async getPageScreenshot(browser: Browser, i: number, name: string): Promise<void> {
    const page: Page = await this.openTemplate(browser);

    const templatePlatform = this.templateModel ? this.templateModel.platform : 'dataStudio';
    if (templatePlatform === 'sheets') {
      // Sheets template
      console.log('Navigating to', i + 1, 'Page');

      // Navigate to tab via click: FAIL
      if (false) {
        // Wait for nav to exist
        await page.waitForSelector('.docs-sheet-tab', {visible: true});

        // Click on tab
        //$('#\\:y > .goog-inline-block > .goog-inline-block > .goog-inline-block > .docs-sheet-tab-name').click()
        //$('.docs-sheet-tab:nth-of-type(2)').click()
        console.log('Sheets navigating to page', i + 1);

        const elementClick = `.docs-sheet-tab:nth-of-type(${i + 1})`;
        //await page.click(elementClick);
        await page.$eval(elementClick, nav => (nav as any).click());
        console.log('Sheets navigated to page', i + 1, page.url());
      }

      // Navigate to tab directly via URL
      if (this.templateModel && this.templateModel.tabs && this.templateModel.tabs.length > i) {
        const url =
          this.linkGoogleSheets +
          this.templateModel.spreadsheetId +
          this.linkGoogleSheetsSuffixPage +
          this.templateModel.tabs[i];
        await page.goto(url, {timeout: 60000});
      } else {
        console.log('Page', i + 1, 'Skipped');
        return page.close();
      }

      //await page.addStyleTag({content: this.style});
      await wait(5000);
    } else if (templatePlatform === 'dataStudio' || templatePlatform === 'sheetsDataStudio') {
      // Data Studio template
      if (i > 0) {
        // Wait for nav to exist
        while ((await page.$('.xap-nav-menu-content')) === null) {
          await wait(1000);
        }
        console.log('Navigating to', i + 1, 'Page');
        await page.$eval(`.xap-nav-menu-content div.ng-star-inserted:nth-of-type(${i + 1})`, nav =>
          (nav.children[0].children[0] as any).click()
        );
        // $('.xap-nav-menu-content div.ng-star-inserted:nth-of-type(1)')[0].children[0].children[0].click()
      }

      console.log('Page', i + 1, 'URL', page.url());
      await page.addStyleTag({content: this.style});
      await wait(5000); // initial wait for angular to load the page

      // Wait until loading is over
      // const start = Date.now();
      while (true) {
        await wait(1000);
        // Check if page is rendered
        const isPageRendered = (await page.$$('.page-rendered')).length > 0;
        // or if loading is hidden
        const isLoaderHidden = await page.$eval('mat-progress-bar', (elem: any) => elem.style.display === 'none');
        if (isPageRendered || isLoaderHidden) {
          await wait(1000); // final wait, to make sure
          break;
        }

        // // polling for more than 1 minute
        // if(Date.now() - start > 60*1000) {
        //   // Polling got stuck :(
        //   await page.close();
        //   return this.getPageScreenshot(browser, i, name);
        // }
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
    }

    // Save screenshot, using explicit bounding box for Sheets templates
    const boundingBox = await this.getReportBBOX(page);

    if (this.templateModel && this.templateModel.tabs && this.templateModel.tabs.length > i) {
      const parts = this.templateModel.tabs[i].split(',');

      if (parts.length === 3 && !isNaN(Number(parts[1])) && !isNaN(Number(parts[2]))) {
        boundingBox.width = Number(parts[1]);
        boundingBox.height = Number(parts[2]);
      }
    }

    const base64 = await page.screenshot({encoding: 'base64', clip: boundingBox});
    const buffer = Buffer.from(base64 as any, 'base64');

    const screenshotFolder = 'screenshots/' + (this.templateModel ? this.templateModel.id : this.connector.type);
    const file = defaultBucket.file(`${screenshotFolder}/${i + 1}. ${name}.png`);
    await file.save(buffer);

    console.log('Page', i + 1, 'Done');

    return page.close();
  }

  async getInnerText(el: ElementHandle) {
    return ((await ((await el.getProperty('textContent')) as JSHandle).jsonValue()) as string).trim();
  }

  async test() {
    if (environment === Environment.staging) {
      console.warn('Skipping in staging environment');
      return;
    }

    const systemNotificationUsersSnapshot = await admin.database().ref().child('systemNotifications').once('value');
    const systemNotificationUsers: string[] = systemNotificationUsersSnapshot.exists()
      ? systemNotificationUsersSnapshot.val()
      : [];

    const browser = await this.openBrowser();
    const template = await this.openTemplate(browser);

    // Use template info from connector or from database
    const screenshotFolder = 'screenshots/' + (this.templateModel ? this.templateModel.id : this.connector.type);
    const templateTitle = this.templateModel ? this.templateModel.title : this.connector.title;
    const templatePlatform = this.templateModel ? this.templateModel.platform : 'dataStudio';

    // Set template connector
    let templateConnectorType = this.connector.type;

    if (this.templateModel && this.templateModel.connectors.length > 0) {
      templateConnectorType = this.templateModel.connectors[0];
    }

    // Get a list of all pages
    let navPages: any[] = [];
    let pageIndexes: number[] = [];
    let pagesNames: string[] = [];

    if (templatePlatform === 'dataStudio' || templatePlatform === 'sheetsDataStudio') {
      await wait(1000); // Wait for nav to exist
      navPages = await template.$$('.xap-nav-item-label');
      pagesNames = await Promise.all(navPages.map(async pageEl => this.getInnerText(pageEl)));
      pageIndexes = navPages.map((pageEl, i) => i);
    } else if (templatePlatform === 'sheets') {
      await template.waitForSelector('.docs-sheet-tab-name', {visible: true});
      navPages = await template.$$('.docs-sheet-tab-name');
      pagesNames = await Promise.all(navPages.map(async pageEl => this.getInnerText(pageEl)));
      pagesNames = pagesNames.filter(p => ['PMA Configuration', 'Data', 'Raw Data', 'Blend'].indexOf(p) === -1);
      pageIndexes = pagesNames.map((name, i) => i);
    }

    await template.close();
    console.log('Template pages:', templateTitle, pagesNames.length, JSON.stringify(pagesNames));

    // Delete existing screenshots that are no longer relevant
    const [files]: File[][] = await defaultBucket.getFiles({directory: screenshotFolder});
    await Promise.all(
      files.map(async file => {
        const split = (file.name.split('/').pop() as string).split('.');
        const number = Number(split[0]);
        split.pop();
        split.shift();
        const title = split.join('.').trim();
        if (number > pagesNames.length || pagesNames[number - 1] !== title) {
          console.log('Deleting', file.name);
          await file.delete();
        }
      })
    );

    const errorPages: number[] = [];
    const errorMessages: string[] = [];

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
            await notificationsService.notifyTemplateError(
              systemNotificationUsers,
              templateTitle,
              templateConnectorType,
              i + 1,
              e.errors
            );
            break;
          }
        }
      }

      await pageScreenshot();
    };

    // Bring up tabs up to max concurrency
    await Promise.all(new Array(this.maxConcurrent).fill(null).map(() => pageScreenshot()));

    // Update current status in RTDB for DataStudio templates
    if (!this.templateModel) {
      await admin
        .database()
        .ref()
        .child('templateStatus')
        .child(templateConnectorType)
        .set(errorPages.length === 0 ? Date.now() : false);
      // Update Log with error
      if (errorPages.length > 0) {
        const reference = admin.firestore().collection('connectors').doc(templateConnectorType);
        await LogsService.log(reference, 'templateError', {
          connector: templateConnectorType,
          pages: errorPages,
          messages: errorMessages,
        });
      }
    }

    await browser.close();
  }

  exports(runTimeOpts: functions.RuntimeOptions) {
    const options: RuntimeOptions = {
      ...runTimeOpts,
      timeoutSeconds: 540, // We wait at least 60 seconds after opening the pages for taking the screenshot
      memory: this.memoryRequired, // Chrome takes lots of memory
    };

    return functions
      .runWith(options)
      .pubsub.schedule(this.atMinute + ' * * * *')
      .timeZone('Europe/London')
      .onRun(() => this.test());
  }

  private async getReportBBOX(page: Page) {
    const templatePlatform = this.templateModel ? this.templateModel.platform : 'dataStudio';
    let mainEl: ElementHandle;

    if (templatePlatform === 'sheets') {
      mainEl = (await page.$('.goog-inline-block.grid4-inner-container:nth-of-type(2)')) as ElementHandle;
    } else {
      mainEl = (await page.$('lego-report')) as ElementHandle;
    }

    const bbox = (await mainEl.boundingBox()) as BoundingBox;

    const viewport = page.viewport() as Viewport;

    // Get report's dimensions
    return {
      x: bbox.x,
      y: bbox.y,
      width: Math.min(bbox.width, viewport.width),
      height: Math.min(bbox.height, viewport.height),
    };
  }
}
