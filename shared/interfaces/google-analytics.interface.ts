export interface GAObjectBase {
  id: string;
  name: string;
}

export interface GADataSource extends GAObjectBase {
  profiles: string[];
}

export type GAProfile = GAObjectBase;

export interface GAAccountProperty extends GAObjectBase {
  internalWebPropertyId: string;
}

export interface GAAccount extends GAObjectBase {
  properties: GAAccountProperty[];
}
