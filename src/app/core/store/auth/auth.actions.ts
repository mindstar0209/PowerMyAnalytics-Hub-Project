import { AuthStateModel } from '@store/auth/auth.state';

export namespace Auth {

  export class Sync {
    static readonly type = '[Auth] Sync Auth Data';
  }

  export class SignInWithGoogle {
    static readonly type = '[Auth] Sign In With Google';
  }

  export class UpdateProfile {
    static readonly type = '[Auth] Update Profile';
  }

  export class SignOut {
    static readonly type = '[Auth] Sign Out'
  }

  export class PatchState {
    static readonly type = '[Auth] Patch State';
    constructor(public payload: Partial<AuthStateModel>) {}

  }

}
