import * as moment from 'moment-timezone';
import {isIterable, mapGenerator} from '../../../../../../functions/src/utils/flat-array/flat-array';
import {dayTime, toShortISO} from '@pma/shared/utils/date/date';
import {Task} from '../../../../../../functions/src/background/tasker/tasker';
import {cloneDeep} from 'lodash';

export type ComplexDataResponse = AsyncComplexResponse | PaginationComplexResponse | DateSplitComplexResponse;

export class DataResponse<T = any> {
  constructor(public data: T, public extras: ComplexDataResponse[] = [], timezone?: string) {
    console.info('Created DataResponse', Array.isArray(this.data) ? this.data.length : 'Object', extras);

    if (timezone) {
      this.tz(timezone);
    }
  }

  tz(timezone: string, data?: any): DataResponse {
    if (timezone) {
      if (!data) {
        data = this.data;
      }

      if (isIterable(data)) {
        if (Array.isArray(data)) {
          data.forEach(datum => this.tz(timezone, datum));
        } else { // generator function
          this.data = mapGenerator(data, (datum: any) => {
            this.tz(timezone, datum);
            return datum;
          }) as any;
          // @ts-ignore
          return;
        }
      } else {
        Object.keys(data).forEach(key => {
          const isDateTime = data[key] instanceof Date && data[key].getTime() % dayTime !== 0; // we want to convert DATETIME but not DATE
          const isDateString = typeof data[key] === 'string' && /^\d{4}-\d{2}-\d{2}[T| ]?\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/.test(data[key]);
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


export class AsyncDataResponse extends DataResponse {
  constructor(data: any) {
    super([], [new AsyncComplexResponse(data)]);
  }
}

export class AsyncComplexResponse {
  constructor(public data: any) {
  }

  mutate(task: Task): Task {
    const newTask = cloneDeep(task);
    newTask.auxiliary = newTask.auxiliary || {};

    newTask.auxiliary.async = this.data;
    return newTask;
  }
}

export class PaginationComplexResponse {
  constructor(public page: any) {
  }

  mutate(task: Task): Task {
    const newTask = cloneDeep(task);
    newTask.auxiliary = newTask.auxiliary || {};

    newTask.auxiliary.page = this.page;
    delete newTask.failed; // reset failed counter for the next page
    return newTask;
  }
}

export class DateSplitComplexResponse {
  constructor(public start: Date, public end: Date, public resetAsync = false) {
  }

  mutate(task: Task): Task {
    const newTask = cloneDeep(task);

    newTask.dates = {
      start: toShortISO(this.start),
      end: toShortISO(this.end),
      exclusive: newTask.dates.exclusive || false,
    };

    if (this.resetAsync) {
      delete newTask.auxiliary;
    }

    return newTask;
  }
}

