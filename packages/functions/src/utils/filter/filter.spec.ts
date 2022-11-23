import * as expect from 'expect';
import {indexOf} from 'lodash';
import {ReportFilter} from '../../../../shared/types/filter/filter';
import {FilterUtils} from '../../../../shared/utils/filter/filter';
import {applyFilters} from '../../utils/filter/filter';

describe('Filters', () => {
  const reportData = [
    {clicks: 78, date: '2021-07-01T00:00:00.000Z', impressions: 3004, campaign: 'Campaign 1', status: 'completed'},
    {clicks: 63, date: '2021-07-02T00:00:00.000Z', impressions: 2686, campaign: 'Campaign 1', status: 'active'},
    {clicks: 24, date: '2021-07-03T00:00:00.000Z', impressions: 1335, campaign: 'Campaign 1', status: 'paused'},
    {clicks: 26, date: '2021-07-04T00:00:00.000Z', impressions: 1360, campaign: 'Not Campaign 1', status: 'completed'},
    {clicks: 84, date: '2021-07-05T00:00:00.000Z', impressions: 3262, campaign: 'Not Campaign 1', status: 'paused'},
    {clicks: 78, date: '2021-07-06T00:00:00.000Z', impressions: 3265, campaign: 'Campaign 2', status: 'completed'},
    {clicks: 104, date: '2021-07-07T00:00:00.000Z', impressions: 3324, campaign: 'Campaign 2', status: 'completed'},
    {clicks: 111, date: '2021-07-08T00:00:00.000Z', impressions: 3183, campaign: 'Campaign 2', status: 'paused'},
    {clicks: 68, date: '2021-07-09T00:00:00.000Z', impressions: 2835, campaign: 'Campaign 2', status: 'paused'},
    {clicks: 15, date: '2021-07-10T00:00:00.000Z', impressions: 1296, campaign: 'Campaign 2', status: 'paused'},
  ];

  const clicksCountMax = 30;
  const statuses = ['completed', 'active'];

  const reportFilterEditing1: ReportFilter = {
    conditionGroups: [
      {
        groupId: 'group1',
        includeExclude: 'include',
        conditions: [],
        conditionsEditing: [
          {
            conditionId: 'condition1',
            field: {
              type: 'TEXT',
              name: 'campaign',
              label: 'Campaign',
              description: 'Campaign field description',
            },
            operator: 'contains',
            value: '1',
          },
          {
            conditionId: 'condition2',
            field: {
              type: 'TEXT',
              name: 'campaign',
              label: 'Campaign',
              description: 'Campaign field description',
            },
            operator: 'startsWith',
            value: 'Campaign',
          },
        ],
      },
    ],
  };

  const reportFilterEditing2: ReportFilter = {
    conditionGroups: [
      {
        groupId: 'group1',
        includeExclude: 'include',
        conditions: [],
        conditionsEditing: [
          {
            conditionId: 'condition1',
            field: {
              type: 'TEXT',
              name: 'campaign',
              label: 'Campaign',
              description: 'Campaign field description',
            },
            operator: 'contains',
            value: '1',
          },
          {
            conditionId: 'condition2',
            field: {
              type: 'TEXT',
              name: 'campaign',
              label: 'Campaign',
              description: 'Campaign field description',
            },
            operator: 'startsWith',
            value: 'Campaign',
          },
        ],
      },
      {
        groupId: 'group2',
        includeExclude: 'exclude',
        conditions: [],
        conditionsEditing: [
          {
            conditionId: 'condition3',
            field: {
              type: 'NUMBER',
              name: 'clicks',
              label: 'Clicks (All)',
              description: 'Clicks field description',
            },
            operator: '<',
            value: clicksCountMax,
          },
        ],
      },
    ],
  };

  const reportFilterSimple1: ReportFilter = {
    // Already-simplified filter that is missing the 'type' property in the condition
    conditionGroups: [
      {
        includeExclude: 'include',
        conditions: [
          {
            field: 'status',
            operator: 'in',
            value: [...statuses],
          },
        ],
      },
    ],
  };

  it(`Should simplify filter for application`, () => {
    const filterSimplified = FilterUtils.getFiltersSimplified(reportFilterEditing1);
    expect(filterSimplified.conditionGroups[0].conditionsEditing).toBeUndefined(); // Detailed conditions for editing should be removed
    expect(filterSimplified.conditionGroups[0].conditions.length).toBeGreaterThan(0); // Simplied conditions for application are defined
    expect(typeof filterSimplified.conditionGroups[0].conditions[0].field).toBe('string'); // Filter field is a simple string instead of a FilterField
  });

  it(`Should include only campaign 'Campaign 1'`, () => {
    const filterSimplified = FilterUtils.getFiltersSimplified(reportFilterEditing1);

    const dataFiltered = applyFilters(reportData, filterSimplified, true); // Apply dimension filters
    const dataUnwantedCampaigns = dataFiltered.filter(d => d.campaign !== 'Campaign 1');

    expect(dataUnwantedCampaigns.length).toBe(0);
  });

  it(`Should include only campaign 'Campaign 1' and exclude rows with clicks < X`, () => {
    const filterSimplified = FilterUtils.getFiltersSimplified(reportFilterEditing2);

    let dataFiltered = applyFilters(reportData, filterSimplified, true); // Apply dimension filters
    dataFiltered = applyFilters(dataFiltered, filterSimplified, false); // Apply metric filters

    const dataUnwantedClicks = dataFiltered.filter(d => d.clicks < clicksCountMax);
    // console.log('Data unwanted:', dataUnwantedClicks);

    expect(dataFiltered.length).toBe(2);
    expect(dataUnwantedClicks.length).toBe(0);
  });

  it(`Should include only campaigns with desired statuses`, () => {
    const dataFiltered = applyFilters(reportData, reportFilterSimple1, true); // Apply filters when no data type is defined
    const dataWanted = dataFiltered.filter(d => statuses.indexOf(d.status) !== -1);

    expect(dataWanted.length).toBe(5);
  });
});
