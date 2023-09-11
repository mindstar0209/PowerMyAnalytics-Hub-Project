import {HubSpotReportDataConfig} from '../hubspot.connector';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {toShortISO} from '@pma/shared/utils/date/date';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import fs from 'fs';
import path from 'path';
import {HubspotPropertiesSearchLastModifiedDate} from '../constants';

export function formatDateRange(dateRange: DateRange) {
  const dateStart = toShortISO(dateRange.start);
  const start = dateStart.split('-').join('');
  const end = toShortISO(dateRange.end).split('-').join('');
  return {start, end};
}

export function extractDataFromFile(pathToFile: string, field?: string): DataResponse {
  const extractedData = JSON.parse(String(fs.readFileSync(path.join(__dirname, pathToFile))));
  if (field) return new DataResponse(extractedData[field]);
  return new DataResponse(extractedData);
}

export function collectCustomProperties(datum: any, customProperties: Set<string>) {
  const custom = Object.keys(datum).reduce((result: any, key) => {
    if (customProperties.has(key) && datum[key] !== null) {
      result[key] = datum[key];
      delete datum[key];
    }
    return result;
  }, {});

  return JSON.stringify(custom);
}

export function createBody(config: HubSpotReportDataConfig, dateRange: DateRange, properties: any) {
  let filter = {};
  switch (config.filter) {
    case 'created':
      const createdDate = config.type.startsWith('custom_obj_') ? 'hs_createdate' : 'createdate';

      filter = {
        filters: [
          {
            propertyName: createdDate,
            operator: 'GTE',
            value: dateRange.start.getTime(),
          },
          {
            propertyName: createdDate,
            operator: 'LT',
            value: dateRange.end.getTime(),
          },
        ],
      };
      break;
    case 'modified':
      filter = {
        filters: [
          {
            propertyName: HubspotPropertiesSearchLastModifiedDate[config.type],
            operator: 'GTE',
            value: dateRange.start.getTime(),
          },
          {
            propertyName: HubspotPropertiesSearchLastModifiedDate[config.type],
            operator: 'LT',
            value: dateRange.end.getTime(),
          },
          {
            propertyName: 'createdate',
            operator: 'LT',
            value: dateRange.start.getTime(),
          },
        ],
      };
      break;
  }
  return {
    filterGroups: [filter],
    properties: properties,
    limit: 100,
    after: config.page || 0,
  };
}
