import {GoogleSheetsTemplateTester} from './google-sheets.tester';
import {Template} from '../../../../../shared/types/template/template.interface';
import {toMatchImageSnapshot} from 'jest-image-snapshot';
import {Task} from '../../../core/src/scheduler/scheduler';
import {expect} from '@jest/globals';

expect.extend({toMatchImageSnapshot});

describe('GoogleSheetsTemplateTester', () => {
  let templateTester: GoogleSheetsTemplateTester;

  let initialPages: number;
  beforeAll(async () => {
    const browser = (global as any).browser;
    initialPages = (await browser.pages()).length;
  });

  beforeEach(async () => {
    templateTester = new GoogleSheetsTemplateTester();
  });

  const expectNoPages = async () => {
    // Make sure every test closes all pages it opens
    const browser = (global as any).browser;
    const pages = await browser.pages();
    expect(pages.length).toBeLessThanOrEqual(initialPages);
  };

  const template = {
    id: 'tfLNevapBicU1sCecoJd',
    title: 'Test Integration',
    spreadsheetId: '17nEcEpB86czF-JUstcd2PLSkPfeBHrkswXIvXHO4kX4',
    tabs: ['0,240,22']
  } as Template;

  it('should return tasks for each page in the report', async () => {
    const task = {} as Task;
    const tasks = await templateTester.test(template, task);
    expect(tasks).toEqual([{page: {'Test': 0 }}]);

    await expectNoPages();
  }, 60000);

  it('should take a screenshot of a working page', async () => {
    const uploadSpy = jest.spyOn(templateTester, 'upload').mockReturnValue(Promise.resolve());

    const task = {page: {'Test': 0 }} as Task;
    const tasks = await templateTester.test(template, task);
    expect(tasks).toEqual([]);

    expect(uploadSpy).toHaveBeenCalledTimes(1);
    const [path, buffer]: [string, Buffer] = uploadSpy.mock.calls[0];
    expect(path).toEqual(`screenshots/${template.id}/1. Test.png`);
    (expect(buffer) as any).toMatchImageSnapshot({failureThreshold: 1, failureThresholdType: 'percent'});

    await expectNoPages();
  }, 60000);

});
