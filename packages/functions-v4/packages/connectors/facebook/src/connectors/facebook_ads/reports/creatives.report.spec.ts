import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {FacebookAccount} from '../../../facebook.account';
import {FacebookAdsConnector} from '../facebook_ads.connector';
import {FacebookAdsCreativesReport} from './creatives.report';
import {FacebookAdsReportDataConfig} from '../constants';
import {FacebookAPIClient} from '../../../api/facebook.api';
import {FacebookAuth} from '../../../auth/facebook.auth';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

describe('FacebookAdsCreativesReport', () => {
  const account = {id: '123456', accounts: [{id: '456'}]} as unknown as FacebookAccount;

  let report: FacebookAdsCreativesReport;
  let dateRange: DateRange;
  let config: FacebookAdsReportDataConfig;
  let data: any[];

  beforeEach(() => {
    report = new FacebookAdsCreativesReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'creatives', account: account.accounts![0].id};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/creatives.json'));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account: '456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockFacebookAPIClient {
      async creatives(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockFacebookAPIClient() as unknown as FacebookAPIClient;
    jest.spyOn(FacebookAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'creatives');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new FacebookAdsConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new FacebookAdsCreativesReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get expected data', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    const first = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(first.creative_id).toEqual('6520708309552');
    expect(first.title).toEqual('We Love 😍🔥');
    expect(first.body).toEqual(
      'Step into the spotlight with our latest masterpiece - the diva exclusive metallic dress 🤩🔥 Shop now and shine!'
    );
    expect(first.image_hash).toEqual('736b3ede8f4961e0fa7e6210fb17d0b4');
    expect(first.link_to_post).toEqual('https://www.facebook.com/172562649462106/posts/317372217771529/');
    expect(first.destination_url).toEqual('https://www.divaboutiqueonline.com/');
    expect(first.utm).toBeDefined();
    expect(first.utm.campaign).toEqual('{{campaign.name}}');
  });

  it('should recover for body and title', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[1].title).toEqual(undefined);
    expect(res.data[1].body).toEqual(undefined);

    expect(res.data[2].title).toEqual('We Love 😍');
    expect(res.data[2].body).toEqual(
      'POV: you just found your power outfit 🤩🤎 Boss diva @missvanediva in our “Business Talk” skirt set 🍂 \n\nShop new now at www.DivaBoutiqueOnline.com\n\n🔎 Business Talk // Angelic Bow'
    );
  });

  it('should get image_hash from object story video data', async () => {
    const modifiedData = data[0];
    delete modifiedData.image_hash;
    delete modifiedData.asset_feed_spec;
    modifiedData['object_story_spec'] = {video_data: {image_hash: '42'}};
    setupMockReport(() => new DataResponse([modifiedData]));

    const res = await report.report(account, dateRange, config);

    expect(res.data.length).toBeGreaterThan(0);
    expect(res.data[0].image_hash).toEqual('42');
  });

  it('should get image_hash from object story link data', async () => {
    const modifiedData = data[0];
    delete modifiedData.image_hash;
    delete modifiedData.asset_feed_spec;
    modifiedData['object_story_spec'] = {link_data: {child_attachments: [{image_hash: '42'}]}};
    setupMockReport(() => new DataResponse([modifiedData]));

    const res = await report.report(account, dateRange, config);

    expect(res.data.length).toBeGreaterThan(0);
    expect(res.data[0].image_hash).toEqual('42');
  });

  it('should get image_hash from asset feed images data', async () => {
    const modifiedData = data[0];
    delete modifiedData.image_hash;
    delete modifiedData.object_story_spec;
    modifiedData['asset_feed_spec'] = {images: [{hash: '42'}]};
    setupMockReport(() => new DataResponse([modifiedData]));

    const res = await report.report(account, dateRange, config);

    expect(res.data.length).toBeGreaterThan(0);
    expect(res.data[0].image_hash).toEqual('42');
  });

  it('should get image_hash from asset feed videos data', async () => {
    const modifiedData = data[0];
    delete modifiedData.image_hash;
    delete modifiedData.object_story_spec;
    modifiedData['asset_feed_spec'] = {videos: [{thumbnail_url: '42'}]};
    setupMockReport(() => new DataResponse([modifiedData]));

    const res = await report.report(account, dateRange, config);

    expect(res.data.length).toBeGreaterThan(0);
    expect(res.data[0].image_url_old).toEqual('42');
  });

  it('should build utm params', async () => {
    const modifiedData = data[0];
    delete modifiedData.image_hash;
    delete modifiedData.object_story_spec;
    modifiedData['asset_feed_spec'] = {videos: [{thumbnail_url: '42'}]};
    setupMockReport(() => new DataResponse([modifiedData]));

    const res = await report.report(account, dateRange, config);

    expect(res.data.length).toBeGreaterThan(0);
    expect(res.data[0].image_url_old).toEqual('42');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse({after: 'next-page-2'})];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: {after: 'next-page'}});

    expect(reportSpyOn).toHaveBeenCalledWith('456', expect.any(Array), {limit: 500}, 'next-page');

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should not contain deleted fields', async () => {
    data[0].image_hash = 'EMPTY_CHILD_ATTACHMENTS_PLACEHOLDER';
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    const creative = res.data[0];

    expect(creative).not.toHaveProperty('image_hash');
  });
});
