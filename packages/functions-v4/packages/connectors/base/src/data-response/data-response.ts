import {Task} from '@pma-functions/core/src/scheduler/scheduler';
import {flatArrayList, mapGenerator} from '@pma-functions/shared/src/flat-array/flat-array';
import {dayTime, isStartOfTheDay, toShortISO} from '@pma/shared/utils/date/date';
import {cloneDeep} from 'lodash';
import {isAsyncIterable, isIterable, mapAsyncGenerator} from '@pma/shared/utils/generator/generator';

const moment = require('moment-timezone');

export type ComplexDataResponse = AsyncComplexResponse | PaginationComplexResponse | DateSplitComplexResponse;

export function isDateTime(value: any): boolean {
  return value instanceof Date && value.getTime() % dayTime !== 0; // we want to convert DATETIME but not DATE
}

export function isDateTimeString(value: any): boolean {
  return (
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2}[T| ]?\d{2}:\d{2}:\d{2}(\.\d{3})?Z?(\+\d{2}:\d{2})?$/.test(value)
  );
}

export enum DataTypeEnum {
  ARRAY = 'Array',
  GENERATOR = 'Generator',
  ASYNC_GENERATOR = 'AsyncGenerator',
  OBJECT = 'Object',
}

export class DataResponse<T = any> {
  public type: DataTypeEnum;

  constructor(public data: T, public extras: ComplexDataResponse[] = [], timezone?: string) {
    // console.info('Created DataResponse', Array.isArray(this.data) ? this.data.length : 'Object', extras);

    this.type = Array.isArray(data) ? DataTypeEnum.ARRAY :
      isIterable(data) ? DataTypeEnum.GENERATOR :
        isAsyncIterable(data) ? DataTypeEnum.ASYNC_GENERATOR :
          DataTypeEnum.OBJECT;

    if (timezone) {
      this.tz(timezone);
    }
  }

  tz(timezone?: string, data?: any): DataResponse {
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
        }
      } else {
        Object.keys(data).forEach(key => {
          if (isDateTime(data[key]) || isDateTimeString(data[key])) {
            data[key] = moment.tz(data[key], timezone).format().substr(0, 19); // convert + trim the timezone info
          } else if (data[key] && typeof data[key] === 'object') {
            this.tz(timezone, data[key]);
          }
        });
      }
    }

    return this;
  }

  map(callback: (value: any, index: number) => any): DataResponse {
    switch (this.type) {
      case DataTypeEnum.ARRAY:
        this.data = (this.data as unknown as any[]).map(callback) as any;
        break;
      case DataTypeEnum.GENERATOR:
        this.data = mapGenerator(this.data as Generator<any>, callback) as any;
        break;
      case DataTypeEnum.ASYNC_GENERATOR:
        this.data = mapAsyncGenerator(this.data as AsyncGenerator<any>, callback) as any;
        break;
      default:
        throw new Error('DataResponse.map: unsupported data type');
    }

    return this;
  }

  objectEntries() {
    const data = this.data as any;
    this.data = Object.entries(data) as T;
    this.type = DataTypeEnum.ARRAY;
    return this;
  }

  objectValues() {
    const data = this.data as any;
    this.data = Object.values(data) as T;
    this.type = DataTypeEnum.ARRAY;
    return this;
  }

  forEach(callback: (value: any, index: number) => any): void {
    (this.data as unknown as any[]).forEach(callback);
  }

  filter(callback: (value: any, index: number) => any): DataResponse {
    this.data = (this.data as unknown as any[]).filter(callback) as any;
    return this;
  }

  flatten(depth = 1) {
    this.data = flatArrayList(this.data as unknown as any[]);
    return this;
  }

  concat(arr: any[]): DataResponse {
    this.data = (this.data as unknown as any[]).concat(arr) as any;
    return this;
  }

  at(index: number) {
    return (this.data as unknown as any[]).at(index);
  }

  get length() {
    return (this.data as unknown as any[]).length;
  }

  isIterable() {
    return isIterable(this.data) || isAsyncIterable(this.data);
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
    newTask.async = this.data;
    return newTask;
  }
}

export class PaginationComplexResponse {
  constructor(public page: any) {
  }

  mutate(task: Task): Task {
    const newTask = cloneDeep(task);
    newTask.page = this.page;
    delete newTask.failed; // reset failed counter for the next page
    return newTask;
  }
}

export const dateSplitDefaultFormat = 'YYYY-MM-DDTHH:mm:ss.SSS[Z]';

export class DateSplitComplexResponse {
  constructor(public start: Date, public end: Date, public resetAsync = false) {
  }

  mutate(task: Task): Task {
    const newTask = cloneDeep(task);
    const dateSensitive = !isStartOfTheDay(this.end) || !isStartOfTheDay(this.start);

    newTask.dates = {
      start: dateSensitive ? moment(this.start).format(dateSplitDefaultFormat) : toShortISO(this.start),
      end: dateSensitive ? moment(this.end).format(dateSplitDefaultFormat) : toShortISO(this.end),
      exclusive: newTask.dates?.exclusive || false,
    };

    if (this.resetAsync) {
      delete newTask.async;
      delete newTask.page;
      delete newTask.resets; // reset resets counter for the split dates tasks
    }

    delete newTask.failed; // reset failed counter for the split dates tasks

    return newTask;
  }
}
