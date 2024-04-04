import {ScreenshotError, TemplateTester} from './base.tester';
import {Template} from '@pma/shared/types/template/template.interface';
import {wait} from '@pma/shared/utils/wait/wait';
import {BoundingBox, ElementHandle, Page, Viewport} from 'puppeteer';
import {Task} from '@pma-functions/core/src/scheduler/scheduler';
import {inspectDeviceMemory, memoryLog} from '@pma/shared/utils/inspect/memory';

const DATA_STUDIO_REPORT = 'https://datastudio.google.com/u/0/reporting/';

export class DataStudioTemplateTester extends TemplateTester {
  types = ['dataStudio', 'sheetsDataStudio'];

  style = `
    report-navigation-drawer, header-zone, .dataUpdateInfo {display: none;}
    .mainBlock {padding: 0 !important; padding-left: 0 !important;}
    .scaleSizeHolder {margin-top: 0 !important;}
    .down-scaled {transform: none !important;}
  `;

  async test(template: Template, task: Task): Promise<Task[]> {
    await inspectDeviceMemory();

    const browser = await this.getBrowser();
    const page = await browser.newPage();
    await page.setViewport({width: this.pageDim, height: this.pageDim}); // Must set this for Chrome to figure out the size
    memoryLog('Browser page created');
    await inspectDeviceMemory();

    const url = template.url ?? (DATA_STUDIO_REPORT + template.templateId);
    console.log('Opening', url);
    await page.goto(url, {timeout: 60000});
    await page.waitForSelector('ng2-report'); // Wait for full page load
    memoryLog('Page opened');
    await inspectDeviceMemory();

    const navPages = await page.$$('.xap-nav-item-label');
    let pageIndex = 1;
    let pageName = 'Main';

    if (navPages.length > 0) {
      // If not requesting to screenshot a specific page, create separate tasks for each page in the report
      if (!('page' in task)) {
        await page.close();

        return navPages.map((_, i) => {
          const taskClone: Task = {...task};
          taskClone.page = i;
          return taskClone;
        });
      }

      // When requesting a specific page, navigate to it, and take a screenshot
      pageName = await this.getInnerText(navPages[task.page]);
      pageIndex = task.page + 1;

      await page.$eval(`.xap-nav-menu-content div.ng-star-inserted:nth-of-type(${pageIndex})`, nav =>
        (nav.children[0].children[0] as any).click()
      );
    }

    await page.addStyleTag({content: this.style});
    await wait(5000); // initial wait for angular to load the page

    // Wait until loading is over
    while (true) {
      // Check if page is rendered
      const isPageRendered = (await page.$$('.page-rendered')).length > 0;
      // or if loading is hidden
      const isLoaderHidden = await page.$eval('mat-progress-bar', (elem: any) => elem.style.display === 'none');
      if (isPageRendered || isLoaderHidden) {
        break;
      }
      await wait(1000);
    }

    const errorEls = await page.$$('.error');
    if (errorEls.length > 0) {
      await page.$eval('.wrench-error-icon, .triangle-error-icon', icon => (icon as any).click()); // Click on the error

      // Get error text
      const paragraphs = await page.$$('.apps-script-message-dialog p, .errorDialog p');
      const errorText: string = (await Promise.all(paragraphs.map(async p => this.getInnerText(p)))).join('\n\n');

      await page.close();
      throw new ScreenshotError(pageIndex, errorEls.length, errorText);
    }

    const path = `screenshots/${task.refId}/${pageIndex}. ${pageName}.png`;
    const bbox = await this.getReportBBOX(page, pageIndex, template);
    await this.uploadScreenshot(page, path, bbox);
    if (pageIndex === 1) {
      await this.uploadScreenshot(page, `screenshots/${task.refId}/main.png`, bbox);
    }
    await page.close();

    return [];
  }

  async getReportBBOX(page: Page, pageIndex: number, template: Template) {
    const mainEl = (await page.$('ng2-report')) as ElementHandle;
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
