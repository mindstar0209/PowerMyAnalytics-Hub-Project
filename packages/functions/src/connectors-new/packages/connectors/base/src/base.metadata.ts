export class MetadataColor {
  constructor(public base: string, public contrast: string) {
  }
}

export interface OptionalMetadata {
  logo: string;
  websiteType: string;
}

export class Metadata {
  logo: string;
  websiteType: string; // Id for link to www website

  constructor(private type: string, public title: string, public color?: MetadataColor, optional?: OptionalMetadata) {
    this.logo = (optional && optional.logo) || this.type + '/' + this.type;
    this.websiteType = (optional && optional.websiteType) || type;
  }
}
