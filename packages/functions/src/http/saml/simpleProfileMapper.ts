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
      id: 'firstName',
      optional: false,
      displayName: 'First Name',
      description: 'The given name of the user',
      multiValue: false,
    },
    {
      id: 'lastName',
      optional: false,
      displayName: 'Last Name',
      description: 'The surname of the user',
      multiValue: false,
    },
    {
      id: 'displayName',
      optional: true,
      displayName: 'Display Name',
      description: 'The display name of the user',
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
      id: 'mobilePhone',
      optional: true,
      displayName: 'Mobile Phone',
      description: 'The mobile phone of the user',
      multiValue: false,
    },
    {
      id: 'groups',
      optional: true,
      displayName: 'Groups',
      description: 'Group memberships of the user',
      multiValue: true,
    },
  ];

  static fromMetadata(metadata: any) {
    class CustomProfileMapper extends SimpleProfileMapper {
      constructor(user: any) {
        super(user);
        if (!(this instanceof CustomProfileMapper)) {
          return new CustomProfileMapper(user);
        }
      }
    }
    Object.setPrototypeOf(CustomProfileMapper.prototype, SimpleProfileMapper.prototype);
    CustomProfileMapper.prototype.metadata = metadata;
    return (user: any) => new CustomProfileMapper(user);
  }

  getClaims() {
    type Claim = {[key: string]: string | string[]};
    let claims: Claim = {};
    this.metadata.forEach(entry => {
      claims[entry.id as string] = entry.multiValue ? this._pu[entry.id].split(',') : this._pu[entry.id];
    });
    return Object.keys(claims).length && claims;
  }

  getNameIdentifier() {
    return {
      nameIdentifier: this._pu.userName,
      nameIdentifierFormat: this._pu.nameIdFormat,
      nameIdentifierNameQualifier: this._pu.nameIdNameQualifier,
      nameIdentifierSPNameQualifier: this._pu.nameIdSPNameQualifier,
      nameIdentifierSPProvidedID: this._pu.nameIdSPProvidedID,
    };
  }
}

export default SimpleProfileMapper;
