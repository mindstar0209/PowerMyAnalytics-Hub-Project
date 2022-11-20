export interface Dictionary<T = any> {
  [index: string]: T;
}

export type TypedDictionary<T extends symbol | string, S = any> = {
  [key in T]?: S;
};
