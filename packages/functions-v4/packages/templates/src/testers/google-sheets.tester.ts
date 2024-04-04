import {TemplateTester} from './base.tester';
import {Template} from '@pma/shared/types/template/template.interface';
import {wait} from '@pma/shared/utils/wait/wait';
import {BoundingBox, ElementHandle, Page, Viewport} from 'puppeteer';
import {Task} from '@pma-functions/core/src/scheduler/scheduler';
import {inspectDeviceMemory, memoryLog} from '@pma/shared/utils/inspect/memory';

export class GoogleSheetsTemplateTester extends TemplateTester {
  types = ['sheets'];

  linkGoogleSheets = 'https://docs.google.com/spreadsheets/d/';
  linkGoogleSheetsSuffix = '/edit?usp=sharing';
  linkGoogleSheetsSuffixPage = '/edit#gid=';

  async test(template: Template, task: Task): Promise<Task[]> {
    await inspectDeviceMemory();

    const browser = await this.getBrowser();
    const page = await browser.newPage();
    await page.setViewport({width: this.pageDim, height: this.pageDim}); // Must set this for Chrome to figure out the size
    memoryLog('Browser page created');
    await inspectDeviceMemory();

    // If not requesting a specific page, create separate tasks for each page in the spreadsheet
    if (!('page' in task)) {
      const url = template.url ?? (this.linkGoogleSheets + template.spreadsheetId + this.linkGoogleSheetsSuffix);
      console.log('Opening', url);
      await page.goto(url, {timeout: 60000});
      memoryLog('Page opened');
      await inspectDeviceMemory();

      // Wait for sheet tabs
      await page.waitForSelector('.docs-sheet-tab-name', {visible: true});
      const navPages = await page.$$('.docs-sheet-tab-name');
      let pagesNames = await Promise.all(navPages.map(async pageEl => this.getInnerText(pageEl)));

      // Filter out unwanted sheets
      pagesNames = pagesNames.filter(p => ['Data', 'Transform'].indexOf(p) === -1);
      await page.close();

      return pagesNames.map((pageName, i) => {
        const taskClone: Task = {...task};
        taskClone.page = {[pageName]: i};
        return taskClone;
      });
    }

    // When requesting a specific page, navigate to it and take a screenshot
    const pageName = Object.keys(task.page)[0];
    const pageIndex = task.page[pageName];

    // Navigate to sheet tab via URL
    if (template.tabs && template.tabs.length > pageIndex) {
      const url = (template.url ??  this.linkGoogleSheets + template.spreadsheetId) +
        this.linkGoogleSheetsSuffixPage + template.tabs[pageIndex];
      console.log('Opening', url);
      await page.goto(url, {timeout: 60000});
      memoryLog('Page opened');
      await inspectDeviceMemory();
    } else {
      await page.close();
      return [];
    }

    // Wait for angular to load the page
    await wait(5000);

    // Upload screenshot
    const path = `screenshots/${template.id}/${pageIndex + 1}. ${pageName}.png`;
    const bbox = await this.getReportBBOX(page, pageIndex, template);
    await this.uploadScreenshot(page, path, bbox);
    await page.close();

    return [];
  }

  async getReportBBOX(page: Page, pageIndex: number, template: Template) {
    const mainEl = (await page.$('.goog-inline-block.grid4-inner-container:nth-of-type(2)')) as ElementHandle;
    const bbox = (await mainEl.boundingBox()) as BoundingBox;
    const viewport = page.viewport() as Viewport;

    // Use explicit bounding box defined in template
    let explicitWidth;
    let explicitHeight;
    if (template.tabs && template.tabs.length > pageIndex) {
      const parts = template.tabs[pageIndex].split(',');

      if (parts.length === 3 && !isNaN(Number(parts[1])) && !isNaN(Number(parts[2]))) {
        explicitWidth = Number(parts[1]);
        explicitHeight = Number(parts[2]);
      }
    }

    // Get report's dimensions
    return {
      x: bbox.x,
      y: bbox.y,
      width: explicitWidth ? explicitWidth : Math.min(bbox.width, viewport.width),
      height: explicitHeight ? explicitHeight : Math.min(bbox.height, viewport.height),
    };
  }
}
