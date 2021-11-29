import {BoundingBox, Browser, ElementHandle, JSHandle, launch, Page} from 'puppeteer';
import {defaultBucket} from '@pma-functions/core/lib/src/firebase';
import {Template} from '@pma/shared/lib/types/template/template.interface';
import {Task} from '@pma-functions/core/lib/src/scheduler/scheduler';

export class ScreenshotError extends Error {
  constructor(public page: number, public errors: number, public text: string) {
    super('Page ' + page + '; ' + errors + ' Errors');
  }
}

export abstract class TemplateTester {
  abstract type: string;
  pageDim = 1920;

  static browser: Browser;

  async getBrowser(): Promise<Browser> {
    // For tests, where puppeteer is defined globally
    const globalBrowser = (global as any).browser;
    if (globalBrowser) {
      return globalBrowser;
    }

    if (!TemplateTester.browser) {
      const args = [
        `--window-size=${this.pageDim},${this.pageDim}`,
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

      TemplateTester.browser = await launch({headless: true, args});
    }

    return TemplateTester.browser;
  }

  async getInnerText(el: ElementHandle) {
    return (await ((await el.getProperty('textContent')) as JSHandle).jsonValue() as string).trim();
  }

  abstract test(template: Template, task: Task): Promise<Task[]>;

  abstract getReportBBOX(page: Page): Promise<BoundingBox>;

  async upload(path: string, buffer: Buffer) {
    const file = defaultBucket.file(path);
    await file.save(buffer);
  }

  async uploadScreenshot(page: Page, path: string) {
    const bbox = await this.getReportBBOX(page);

    const base64 = await page.screenshot({encoding: 'base64', clip: bbox});
    const buffer = Buffer.from(base64 as any, 'base64');

    await this.upload(path, buffer);
  }
}