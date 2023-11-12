import Puppeteer, {BoundingBox, Browser, ElementHandle, JSHandle, Page} from 'puppeteer';

import {Template} from '@pma/shared/types/template/template.interface';
import {Task} from '@pma-functions/core/src/scheduler/scheduler';
import {Bucket} from '@google-cloud/storage';

export class ScreenshotError extends Error {
  constructor(public page: number, public errors: number, public text: string) {
    super('Page ' + page + '; ' + errors + ' Errors');
  }
}

export abstract class TemplateTester {
  abstract types: string[];
  pageDim = 1920 * 2; // Page dimension in pixels, must be bigger than template

  static browser: Browser;

  constructor(protected bucket: Bucket) {}

  async getBrowser(): Promise<Browser> {
    // For tests, where puppeteer is defined globally
    const globalBrowser = (global as any).browser;
    if (globalBrowser) {
      return globalBrowser;
    }

    if (!TemplateTester.browser) {
      const args = [
        `--window-size=${this.pageDim},${this.pageDim}`,
        '--lang=en-US,en', // set browser language
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--no-first-run',
        '--no-zygote',
      ];

      if (process.platform !== 'win32') {
        args.push('--single-process');
      }

      // Using `Puppeteer.launch` is mandatory for it to work in Cloud Functions
      // https://stackoverflow.com/questions/69494700/puppeteer-launcher-error-results-with-undefined
      TemplateTester.browser = await Puppeteer.launch({
        headless: true,
        env: {LANGUAGE: 'en_US'},
        args,
      });
    }

    return TemplateTester.browser;
  }

  async getInnerText(el: ElementHandle) {
    return ((await ((await el.getProperty('textContent')) as JSHandle).jsonValue()) as string).trim();
  }

  abstract test(template: Template, task: Task): Promise<Task[]>;

  abstract getReportBBOX(page: Page, pageIndex: number, template: Template): Promise<BoundingBox>;

  async upload(path: string, buffer: Buffer) {
    const file = this.bucket.file(path);
    await file.save(buffer);
  }

  async uploadScreenshot(page: Page, path: string, bbox: BoundingBox) {
    const base64 = await page.screenshot({encoding: 'base64', clip: bbox});
    const buffer = Buffer.from(base64 as any, 'base64');

    await this.upload(path, buffer);
  }
}
