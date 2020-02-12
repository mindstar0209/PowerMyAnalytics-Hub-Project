export type complexDataResponse = AsyncComplexResponse | PaginationComplexResponse | DateSplitComplexResponse;

export class DataResponse {
  constructor(public data: any[], public extras: complexDataResponse[] = []) {
    console.info('Created DataResponse', this.data.length || JSON.stringify(this.data), extras);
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
