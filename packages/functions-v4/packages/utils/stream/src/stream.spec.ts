import {setupFirebaseTestEnvironment, uploadTestFile} from '@pma-functions/core/src/firebase.extend-spec';
import {
  chainStreams,
  replaceStream,
  SkipLinesStream,
  SliceEndOfStream,
  streamAsyncGenerator,
  streamFileFromZip,
  streamGzip,
  streamHash,
  streamJSONArray,
  streamStringify,
} from './stream';
import {asyncGeneratorToArray, sliceAsyncGenerator} from '@pma/shared/utils/generator/generator';

describe('stream', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  it('should load large csv from zip using stream', async () => {
    const downloadUrl = await uploadTestFile(testEnvironment.bucket, 'tests-assets/bing-csv.zip');

    const textStream = await streamFileFromZip(downloadUrl);
    const parser = require('csv-parser');
    const csvStream = chainStreams([textStream as any, new SkipLinesStream(10), parser(), new SliceEndOfStream(2)]);

    let counter = 0;
    for await (const datum of csvStream) {
      if (counter === 0) {
        expect(datum).toEqual({
          TimePeriod: '2023-04-28',
          CampaignId: '60822994',
          AdGroupId: '1078363662',
          AdId: '79714661452675',
          KeywordId: '20371052585',
          DestinationUrl: '',
          BidMatchType: 'Phrase',
          DeliveredMatchType: 'Phrase (close variant)',
          Impressions: '1',
          Clicks: '1',
          Spend: '0.38',
          AveragePosition: '0.00',
          SearchQuery: 'callaway heavenwood #7',
          ConversionsQualified: '0.00',
          Language: 'English',
          Network: 'Microsoft sites and select traffic',
          TopVsOther: 'Microsoft sites and select traffic - top',
          DeviceType: 'Tablet',
          DeviceOS: 'iOS',
          Assists: '0',
          Revenue: '0.00',
          CustomerId: '10792',
          CustomerName: 'Callaway Golf',
        });
      }
      counter += 1;
    }

    expect(counter).toEqual(830_485);
  }, 180_000);

  it('should load large gunzip using stream', async () => {
    const downloadUrl = await uploadTestFile(testEnvironment.bucket, 'tests-assets/large-amazon-report-example.gz');
    const stream = await streamGzip(downloadUrl);
    let counter = 0;
    for await (const buffer of stream) {
      counter += buffer.length;
    }
    expect(counter).toEqual(266_143_452);
  }, 180_000);

  it('should successfully replace string in stream', async () => {
    const downloadUrl = await uploadTestFile(testEnvironment.bucket, 'tests-assets/large-amazon-report-example.gz');
    const stream = chainStreams([
      (await streamGzip(downloadUrl)) as any,
      replaceStream(/"campaignId": ?(\d+)/g, '"campaignId":$1,"newCampaignId":"$1"'),
    ]);
    const json = streamJSONArray(stream);
    const sample = sliceAsyncGenerator(streamAsyncGenerator(json), 0, 1000) as AsyncGenerator<any>;
    for await (const item of sample) {
      expect(typeof item.campaignId).toBe('number');
      expect(typeof item.newCampaignId).toBe('string');
    }
  }, 180_000);

  it('should load large json array from gzip using stream', async () => {
    const downloadUrl = await uploadTestFile(testEnvironment.bucket, 'tests-assets/large-amazon-report-example.gz');
    const stream = await streamGzip(downloadUrl);
    const json = streamJSONArray(stream);

    let counter = 0;
    for await (const _ of json) {
      counter += 1;
    }
    expect(counter).toEqual(383_580);
  }, 180_000);

  it('should stringify string in a stream', async () => {
    const data = [{a: 1}, {a: 2}, {a: 3}];
    const stream = streamStringify(data);
    const bufferArray = await asyncGeneratorToArray(streamAsyncGenerator(stream));
    const textArray = bufferArray.map(buffer => buffer.toString());
    const text = textArray.join('');
    expect(text).toEqual(JSON.stringify(data));
  });

  it('should hash a text stream correctly', async () => {
    const data = ['a', 'b', 'c'];
    const stream = streamStringify(data);
    const hash = await streamHash(stream);
    expect(hash).toEqual('c29a5747d698b2f95cdfd5ed6502f19d');
  });
});
