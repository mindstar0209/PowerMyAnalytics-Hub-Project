const moment = require('moment-timezone');
import {dayTime} from '../../../../../shared/utils/date/date';
import {isIterable, mapGenerator} from '../../../utils/flat-array/flat-array';

export type ComplexDataResponse = AsyncComplexResponse | PaginationComplexResponse | DateSplitComplexResponse;

export class DataResponse<T = any> {
  constructor(public data: T, public extras: ComplexDataResponse[] = [], timezone?: string) {
    console.info('Created DataResponse', Array.isArray(this.data) ? this.data.length : 'Object', extras);

    if (timezone) {
      this.tz(timezone);
    }
  }

  tz(timezone: string, data?: any) {
    if (timezone) {
      if (!data) {
        data = this.data;
      }

      if (isIterable(data)) {
        if (Array.isArray(data)) {
          data.forEach(datum => this.tz(timezone, datum));
        } else {
          // generator function
          this.data = mapGenerator(data, (datum: any) => {
            this.tz(timezone, datum);
            return datum;
          }) as any;
          return;
        }
      } else {
        Object.keys(data).forEach(key => {
          if (Array.isArray(data[key])) {
            // `Data contains an array at key '${key}': ${JSON.stringify(data[key])}`
            return;
          }

          const isDateTime = data[key] instanceof Date && data[key].getTime() % dayTime !== 0; // we want to convert DATETIME but not DATE
          const isDateString =
            typeof data[key] === 'string' && /^\d{4}-\d{2}-\d{2}[T| ]?\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/.test(data[key]);
          if (isDateTime || isDateString) {
            data[key] = moment.tz(data[key], timezone).format().substr(0, 19); // convert + trim the timezone info
          } else if (data[key] && typeof data[key] === 'object') {
            this.tz(timezone, data[key]);
          }
        });
      }
    }

    return this;
  }

  map(callback: any) {
    this.data = (this.data as unknown as any[]).map(callback) as any;
    return this;
  }
}

export class AsyncComplexResponse {
  constructor(public data: any) {}
}

export class PaginationComplexResponse {
  constructor(public page: any) {}
}

export class DateSplitComplexResponse {
  constructor(public start: Date, public end: Date, public resetAsync = false) {}
}

export class AsyncDataResponse extends DataResponse {
  constructor(data: any) {
    if (Array.isArray(data)) {
      super(
        [],
        data.map(datum => new AsyncComplexResponse(datum))
      );
    } else {
      super([], [new AsyncComplexResponse(data)]);
    }
  }
}
