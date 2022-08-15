import {SchemaMonitor} from './schema.monitor';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {SchemaItem} from '@pma/shared/types/connector';
import {toShortISO} from '@pma/shared/utils/date/date';

const mockSchema = [
  {
    name: 'test_field',
    label: 'Test Field',
  },
] as SchemaItem[];

describe('SchemaMonitor', () => {
  const testEnvironment = setupFirebaseTestEnvironment();
  let monitor: SchemaMonitor;
  let alertSpy: jest.SpyInstance;

  beforeEach(async () => {
    monitor = new SchemaMonitor(testEnvironment.bucket);
    jest.spyOn(monitor, 'getConnectorSchema').mockReturnValue(Promise.resolve(mockSchema));
    alertSpy = jest.spyOn(monitor, 'alertChanges').mockReturnValue(Promise.resolve());
  });

  beforeEach(async () => {
    // https://github.com/firebase/firebase-js-sdk/issues/5875
    try {
      await testEnvironment.bucket.file('schema/test.json').delete();
    } catch (e) {}
  });

  it('should save the schema to the cloud bucket', async () => {
    const file = testEnvironment.bucket.file('schema/test.json');
    await expect(file.download()).rejects.toThrow();

    await monitor.monitor({query: {connectorType: 'test'}} as any);
    expect(alertSpy).not.toHaveBeenCalled();

    await expect(file.download()).resolves.toBeTruthy();
  });

  it('should not send message when schema equals the one in the cloud bucket', async () => {
    const file = testEnvironment.bucket.file('schema/test.json');
    await file.save(JSON.stringify(mockSchema));

    await monitor.monitor({query: {connectorType: 'test'}} as any);
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it('should send a message when schema does not equal the one in the cloud bucket', async () => {
    const file = testEnvironment.bucket.file('schema/test.json');
    await file.save(
      JSON.stringify([
        {
          name: 'test_field',
          label: 'Test Field New Label',
        },
      ])
    );

    await monitor.monitor({query: {connectorType: 'test'}} as any);
    expect(alertSpy).toHaveBeenCalled();
  });

  it('should save the file for historic purposes', async () => {
    const type = 'test';
    await monitor.monitor({query: {connectorType: type}} as any);

    const fileDate = toShortISO(new Date());
    const filePath = `schema/${type}/snapshot-${fileDate}.json`;
    const file = testEnvironment.bucket.file(filePath);

    await expect(file.download()).resolves.toBeTruthy();
  });
});
