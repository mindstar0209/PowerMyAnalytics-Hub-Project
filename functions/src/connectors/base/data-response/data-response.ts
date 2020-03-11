import {Dictionary} from '../../../../../shared/interfaces/dictionary.interface';

export type complexDataResponse = AsyncComplexResponse | PaginationComplexResponse | DateSplitComplexResponse;

export class DataResponse {
  constructor(public data: any[], public extras: complexDataResponse[] = []) {
    console.info('Created DataResponse', this.data.length || 'Object', extras);
  }
}

export class MultiReportDataResponse {
  constructor(public data: Dictionary<any[]>, public extras: complexDataResponse[] = []) {
    const lengths: Dictionary<number> = {};
    Object.keys(data).forEach(key => lengths[key] = data[key].length);
    console.info('Created MultiReport DataResponse', lengths, extras);
  }
}

export class AsyncComplexResponse {
  constructor(public data: any) {
  }
}

export class PaginationComplexResponse {
  constructor(public page: any) {
  }
}

export class DateSplitComplexResponse {
  constructor(public start: Date, public end: Date) {
  }
}

export class AsyncDataResponse extends DataResponse {
  constructor(data: any) {
    super([], [new AsyncComplexResponse(data)]);
  }
}
