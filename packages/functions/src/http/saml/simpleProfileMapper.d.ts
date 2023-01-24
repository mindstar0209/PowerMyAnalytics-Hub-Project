interface SimpleProfileMapper {
  _pu: any;
  metadata: {
    id: string;
    optional: boolean;
    displayName: string;
    description: string;
    multiValue: boolean;
  }[];
  getClaims(): any;
  getNameIdentifier(): {
    nameIdentifier: string;
    nameIdentifierFormat: string;
    nameIdentifierNameQualifier: string;
    nameIdentifierSPNameQualifier: string;
    nameIdentifierSPProvidedID: string;
  };
}

declare function SimpleProfileMapper(pu: any): SimpleProfileMapper;
declare namespace SimpleProfileMapper {
  function fromMetadata(metadata: any): any;
}

declare module 'SimpleProfileMapper' {
  export = SimpleProfileMapper;
}
