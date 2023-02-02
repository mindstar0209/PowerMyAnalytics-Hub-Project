class SimpleProfileMapper {
  _pu: any;
  constructor(pu: any) {
    if (!(this instanceof SimpleProfileMapper)) {
      return new SimpleProfileMapper(pu);
    }
    this._pu = pu;
  }

  metadata = [
    {
      id: 'name',
      optional: false,
      displayName: 'Name',
      description: 'The name of the user',
      multiValue: false,
    },
    {
      id: 'email',
      optional: false,
      displayName: 'E-Mail Address',
      description: 'The e-mail address of the user',
      multiValue: false,
    },
    {
      id: 'picture',
      optional: true,
      displayName: 'picture',
      description: 'The picture of the user',
      multiValue: false,
    },
  ];

  static fromMetadata(metadata: any) {
    class CustomProfileMapper extends SimpleProfileMapper {
      constructor(user: any) {
        super(user);
      }
    }
    return (user: any) => new CustomProfileMapper(user);
  }

  getClaims() {
    type Claim = {[key: string]: string | string[]};
    const claims: Claim = {};
    this.metadata.forEach(entry => {
      claims[entry.id as string] = entry.multiValue ? this._pu[entry.id].split(',') : this._pu[entry.id];
    });
    return Object.keys(claims).length && claims;
  }

  getNameIdentifier() {
    return {
      nameIdentifier: this._pu.email,
      nameIdentifierFormat: 'urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress',
    };
  }
}

export default SimpleProfileMapper;
