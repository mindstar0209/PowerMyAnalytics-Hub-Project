import {DummyDataMonitor} from './dummy-data.monitor';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {SchemaItem} from '@pma/shared/types/connector';
import {arrayToAsyncGenerator} from '@pma-functions/shared/src/generator/generator';

const mockSchema = [
  {
    name: 'delivery_status_emails_sent',
    requestColumn: 'delivery_status_emails_sent',
    label: 'Sent (Campaigns)',
    tables: ['campaigns'],
    dataType: 'NUMBER',
    semantics: {
      conceptType: 'METRIC',
      semanticGroup: 'NUMERIC',
      semanticType: 'NUMBER',
    },
    description: 'The total number of emails confirmed sent for this campaign so far.',
    dummy: {
      mean: 40088,
      round: true,
    },
    join: [],
  },
  {
    name: 'clicks_clicks_total',
    requestColumn: 'clicks_clicks_total',
    label: 'Total clicks',
    tables: ['campaigns'],
    dataType: 'NUMBER',
    semantics: {
      conceptType: 'METRIC',
      semanticGroup: 'NUMERIC',
      semanticType: 'NUMBER',
    },
    description:
      'The total number of times tracked links were clicked by recipients. This count includes multiple clicks from individual recipients.',
    join: [],
  },
  {
    name: 'opens_opens_total',
    requestColumn: 'opens_opens_total',
    label: 'Total opens',
    tables: ['campaigns'],
    dataType: 'NUMBER',
    semantics: {
      conceptType: 'METRIC',
      semanticGroup: 'NUMERIC',
      semanticType: 'NUMBER',
    },
    description:
      'The total number of times the campaign was opened by recipients. This count includes multiple opens from individual recipients.',
    join: [],
  },
  {
    name: 'clicks_click_rate',
    tables: ['campaigns'],
    label: 'Click rate (campaigns)',
    description: 'The percentage of successfully delivered campaigns that registered a click.',
    dataType: 'NUMBER',
    formula: 'SUM(clicks_unique_subscriber_clicks) / SUM(emails_arrived)',
    semantics: {
      conceptType: 'METRIC',
      semanticGroup: 'NUMBER',
      semanticType: 'PERCENT',
    },
    join: [],
  },
  {
    name: 'account_id',
    requestColumn: 'account_id',
    label: 'Account ID',
    tables: ['campaigns'],
    dataType: 'TEXT',
    semantics: {
      conceptType: 'DIMENSION',
      semanticType: 'TEXT',
    },
    description: '',
    join: [],
  },
  {
    name: 'automation_emails_sent',
    requestColumn: 'automation_emails_sent',
    label: 'Sent',
    tables: ['automation_emails', 'automations'],
    dataType: 'NUMBER',
    semantics: {
      conceptType: 'METRIC',
      semanticGroup: 'NUMERIC',
      semanticType: 'NUMBER',
    },
    description: 'The number of emails from the automation that were sent.',
    join: [],
  },
] as SchemaItem[];

const mockSampleRows = [
  {delivery_status_emails_sent: 100, opens_opens_total: 70, clicks_clicks_total: undefined, clicks_click_rate: 0.2},
  {delivery_status_emails_sent: 200, opens_opens_total: 100, clicks_clicks_total: undefined, clicks_click_rate: 0.3},
  {delivery_status_emails_sent: 300, opens_opens_total: 150, clicks_clicks_total: undefined, clicks_click_rate: 0.35},
  {delivery_status_emails_sent: 400, opens_opens_total: 200, clicks_clicks_total: null, clicks_click_rate: 0.4},
  {delivery_status_emails_sent: 1000, opens_opens_total: 0.5, clicks_clicks_total: null, clicks_click_rate: 0.45},
] as any[];

describe('DummyDataMonitor', () => {
  const testEnvironment = setupFirebaseTestEnvironment();
  let monitor: DummyDataMonitor;

  beforeEach(async () => {
    monitor = new DummyDataMonitor(testEnvironment.database);
    jest.spyOn(monitor, 'getConnectorSchema').mockReturnValue(Promise.resolve(mockSchema));
    jest.spyOn(monitor, 'sampleTableRows').mockImplementation(() => arrayToAsyncGenerator(mockSampleRows));
    jest
      .spyOn(monitor, 'updateDummyData')
      .mockImplementation((connector, metricName, dummyData) => Promise.resolve(dummyData));
  });

  it('should get all metrics to update for the given table', async () => {
    const schema = await monitor.getConnectorSchema('mock');

    monitor.overwriteExistingDummy = true;
    const metrics = monitor.getMetricsForTable(schema, 'campaigns');

    expect(metrics.filter(f => f.formula).length).toEqual(0);
    expect(metrics.map(f => f.name).sort()).toStrictEqual([
      'clicks_clicks_total',
      'delivery_status_emails_sent',
      'opens_opens_total',
    ]);
  });

  it('should not get metrics that already have dummy data', async () => {
    const schema = await monitor.getConnectorSchema('mock');

    monitor.overwriteExistingDummy = false;
    const metrics = monitor.getMetricsForTable(schema, 'campaigns');

    expect(metrics.map(f => f.name).sort()).toStrictEqual(['clicks_clicks_total', 'opens_opens_total']);
  });

  it('should not calculate dummy data when there are no sample metric values', async () => {
    const metric = mockSchema.find(f => f.name === 'clicks_clicks_total');
    if (metric) {
      const dummyData = await monitor.getDummyDataForMetrics([metric], arrayToAsyncGenerator(mockSampleRows));
      expect('mean' in dummyData[metric.name]).toBeFalsy();
    }
  });

  it('should correctly calculate dummy data from the sample metric values', async () => {
    const metric = mockSchema.find(f => f.name === 'delivery_status_emails_sent');
    if (metric) {
      // this case is for median value, if adding the functionality should re-add it
      /*monitor.metricAggregator = 'median';
      const dummyData1 = await monitor.getDummyDataForMetrics([metric], arrayToAsyncGenerator(mockSampleRows));
      expect('mean' in dummyData1[metric.name]).toBeTruthy();
      expect(dummyData1[metric.name].mean).toEqual(300);*/

      monitor.metricAggregator = 'mean';
      const dummyData2 = await monitor.getDummyDataForMetrics([metric], arrayToAsyncGenerator(mockSampleRows));
      expect('mean' in dummyData2[metric.name]).toBeTruthy();
      expect(dummyData2[metric.name].mean).toEqual(400);
    }
  });

  it('should correctly determine whether to round the dummy value', async () => {
    const metricDecimal = mockSchema.find(f => f.name === 'clicks_click_rate'); // All decimal values
    if (metricDecimal) {
      const dummyData = await monitor.getDummyDataForMetrics([metricDecimal], arrayToAsyncGenerator(mockSampleRows));
      expect(dummyData.round).toBeFalsy();
    }

    const metricInteger = mockSchema.find(f => f.name === 'delivery_status_emails_sent'); // All integers values
    if (metricInteger) {
      const dummyData = await monitor.getDummyDataForMetrics([metricInteger], arrayToAsyncGenerator(mockSampleRows));
      expect(dummyData[metricInteger.name].round).toBeTruthy();
    }

    const metricIntegerMaybe = mockSchema.find(f => f.name === 'opens_opens_total'); // All integers values except 1
    if (metricIntegerMaybe) {
      const dummyData = await monitor.getDummyDataForMetrics(
        [metricIntegerMaybe],
        arrayToAsyncGenerator(mockSampleRows)
      );
      expect(dummyData.round).toBeFalsy();
    }
  });

  it('should correctly update dummy data', async () => {
    const spy = jest.spyOn(monitor, 'updateDummyData');
    await monitor.monitor({query: {connectorType: 'mailchimp'}} as any);
    expect(spy).toBeCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('mailchimp', 'opens_opens_total', {mean: 104.1, round: false});
  });
});
