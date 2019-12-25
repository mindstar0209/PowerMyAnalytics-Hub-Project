export interface DateRange<T = Date> {
  start: T;
  end: T;
  exclusive?: boolean;
}
