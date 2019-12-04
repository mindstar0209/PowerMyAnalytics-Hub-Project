export interface GAObjectBase {
  id: string;
  name: string;
}


export interface GADataSource extends GAObjectBase {
  profiles: string[];
}

export interface GAProfile extends GAObjectBase {
}

export interface GAAccountProperty extends GAObjectBase {
}

export interface GAAccount extends GAObjectBase {
  properties: GAAccountProperty[]
}
