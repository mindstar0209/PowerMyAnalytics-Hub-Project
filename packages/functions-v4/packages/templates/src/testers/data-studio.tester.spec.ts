import {DataStudioTemplateTester} from './data-studio.tester';
import {Template} from '../../../../../shared/types/template/template.interface';
import {Task} from '@pma/functions/src/background/tasker/tasker';
import {toMatchImageSnapshot} from 'jest-image-snapshot';

expect.extend({toMatchImageSnapshot});

describe('DataStudioTemplateTester', () => {
  let templateTester: DataStudioTemplateTester;

  let initialPages: number;
  beforeAll(async () => {
    const browser = (global as any).browser;
    initialPages = (await browser.pages()).length;
  });

  beforeEach(async () => {
    templateTester = new DataStudioTemplateTester();
  });

  const expectNoPages = async () => {
    // Make sure every test closes all pages it opens
    const browser = (global as any).browser;
    const pages = await browser.pages();
    expect(pages.length).toBeLessThanOrEqual(initialPages);
  };

  const template = {templateId: 'cf42f5de-8177-419f-8e35-30d0eea6015d'} as Template;

  it('should return tasks for each page in the report', async () => {
    const task = {} as Task;
    const tasks = await templateTester.test(template, task);
    expect(tasks).toEqual([
      {'auxiliary': {'page': 0}},
      {'auxiliary': {'page': 1}}
    ]);

    await expectNoPages();
  }, 60000);

  it('should take a screenshot of a working page', async () => {
    const uploadSpy = jest.spyOn(templateTester, 'upload').mockReturnValue(Promise.resolve());

    const task = {'auxiliary': {'page': 0}} as Task;
    const tasks = await templateTester.test(template, task);
    expect(tasks).toEqual([]);

    expect(uploadSpy).toHaveBeenCalledTimes(1);
    const [path, buffer]: [string, Buffer] = uploadSpy.mock.calls[0];
    expect(path).toEqual(`screenshots/${template.templateId}/1.Working.png`);
    expect(buffer).toMatchImageSnapshot();

    await expectNoPages();
  }, 60000);

  it('should extract error from an erroneous page', async () => {
    const uploadSpy = jest.spyOn(templateTester, 'upload').mockReturnValue(Promise.resolve());

    const task = {'auxiliary': {'page': 1}} as Task;

    await templateTester.test(template, task)
      .then(() => {
        throw new Error('Promise resolved instead of rejecting');
      })
      .catch((e: any) => {
        expect(e.errors).toEqual(1);
        expect(e.page).toEqual(2);
        expect(e.text.includes('There was an error caused by the community connector.')).toBeTruthy();
        expect(e.text.includes('Can\'t mix and match fields from different tables')).toBeTruthy();
      });

    expect(uploadSpy).not.toHaveBeenCalled();
    await expectNoPages();
  }, 60000);
});
