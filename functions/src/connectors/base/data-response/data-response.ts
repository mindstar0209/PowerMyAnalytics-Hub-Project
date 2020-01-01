export type complexDataResponse = AsyncComplexResponse | PaginationComplexResponse;

export class DataResponse {
  constructor(public data: any[], public extras: complexDataResponse[] = []) {
    console.info('Created', 'DataResponse', this.data.length, extras);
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

export class AsyncDataResponse extends DataResponse {
  constructor(public data: any) {
    super([], [new AsyncComplexResponse(data)]);
  }
}
