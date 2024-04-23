import {setupFirebaseTestEnvironment, setupLargeGZFile} from '@pma-functions/core/src/firebase.extend-spec';
import {
  chainStreams,
  replaceStream,
  streamAsyncGenerator,
  streamGzip,
  streamHash,
  streamJSONArray,
  streamStringify,
} from './stream';
import {asyncGeneratorToArray, sliceAsyncGenerator} from '@pma/shared/utils/generator/generator';


describe('stream', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let downloadUrl: string;
  beforeEach(async () => {
    downloadUrl = await setupLargeGZFile(testEnvironment.bucket);
  });

  it('should load large gunzip using stream', async () => {
    const stream = await streamGzip(downloadUrl);
    let counter = 0;
    for await (const buffer of stream) {
      counter += buffer.length;
    }
    expect(counter).toEqual(266_143_452);
  });

  it('should successfully replace string in stream', async () => {
    const stream = chainStreams([
      await streamGzip(downloadUrl) as any,
      replaceStream(/"campaignId": ?(\d+)/g, '"campaignId":$1,"newCampaignId":"$1"'),
    ]);
    const json = streamJSONArray(stream);
    const sample = sliceAsyncGenerator(streamAsyncGenerator(json), 0, 1000) as AsyncGenerator<any>;
    for await (const item of sample) {
      expect(typeof item.campaignId).toBe('number');
      expect(typeof item.newCampaignId).toBe('string');
    }
  });

  it('should load large json array from gzip using stream', async () => {
    const stream = await streamGzip(downloadUrl);
    const json = streamJSONArray(stream);

    let counter = 0;
    for await (const _ of json) {
      counter += 1;
    }
    expect(counter).toEqual(383_580);
  }, 120_000);

  it('should stringify string in a stream', async () => {
    const data = [{a: 1}, {a: 2}, {a: 3}];
    const stream = streamStringify(data);
    const bufferArray = await asyncGeneratorToArray(streamAsyncGenerator(stream));
    const textArray = bufferArray.map((buffer) => buffer.toString());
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
