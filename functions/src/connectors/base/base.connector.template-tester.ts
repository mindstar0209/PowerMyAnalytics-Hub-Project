import {DataConnector} from './base.connector';
import * as puppeteer from 'puppeteer';
import {BoundingBox, Browser, ElementHandle, Page} from 'puppeteer';
import {wait} from '../../../../shared/utils/wait/wait';
import {defaultBucket} from '../../../firebase';
import * as functions from 'firebase-functions';

// TODO cwebp everytihng
export class DataConnectorTemplateTester {
  pageDim = 1920;

  style = `
    page-navigation, header-zone, .dataUpdateInfo {display: none;}
    .mainBlock {padding: 0 !important;}
    .scaleSizeHolder {margin-top: 0 !important;}
    .down-scaled {transform: none !important;}
  `;

  constructor(private connector: DataConnector) {
  }

  openBrowser(): Promise<Browser> {
    return puppeteer.launch({
      args: [`--window-size=${this.pageDim},${this.pageDim}`]
    });
  }

  async openTemplate(browser: Browser) {
    // Open a new page
    const page: Page = await browser.newPage();
    await page.setViewport({width: this.pageDim, height: this.pageDim}); // Must set this for Chrome to figure out the size

    // Navigate to template
    await page.goto('https://datastudio.google.com/u/0/reporting/' + this.connector.dataStudioConfig.templateId);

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

  async test() {
    const browser = await this.openBrowser();
    const template = await this.openTemplate(browser);

    // Get available pages
    await wait(1000); // Wait for nav to exist
    const navPages = await template.$$('.page-name'); // Get a list of all pages
    const pagesNames: string[] = await Promise.all(navPages.map(async pageEl => (await (await pageEl.getProperty('textContent')).jsonValue() as string).trim()));

    console.log(pagesNames.length, 'Pages', pagesNames);

    // TODO make sure to empty the directory

    const screenshots = navPages.map(async (pageEl, i) => {
      let page: Page = template;
      if (i > 0) {
        // Go to other page
        page = await this.openTemplate(browser);
        await wait(1000); // Wait for nav to exist
        await page.$eval(`page-item:nth-of-type(${i + 1})`, nav => (nav.children[0] as any).click())
      }

      await page.addStyleTag({content: this.style});

      await wait(60000); // Max time for any data studio request

      console.log('Saving', i + 1, pagesNames[i]);
      const base64 = await page.screenshot({encoding: 'base64', clip: await this.getReportBBOX(page)});
      const buffer = Buffer.from(base64, 'base64');

      const file = defaultBucket.file(`screenshots/${this.connector.type}/${i+1}. ${pagesNames[i]}.png`);
      await file.save(buffer);
    });

    await Promise.all(screenshots);


    await browser.close();
  }

  exports() {
    return functions.runWith({timeoutSeconds: 240}).pubsub.schedule('0 * * * *').timeZone('Europe/London').onRun(() => this.test())
  }
}
