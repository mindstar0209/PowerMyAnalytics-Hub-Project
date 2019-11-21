import { Injectable } from '@angular/core';
import { AuthService } from '@core/services/auth/auth.service';
import { Navigate } from '@ngxs/router-plugin';
import { Action, NgxsOnInit, State, StateContext } from '@ngxs/store';
import { Auth } from '@store/auth/auth.actions';
import { tap } from 'rxjs/operators';
import { UserModel } from '../../../../../shared/models/user.model';

export interface AuthStateModel {
  isInitialized: boolean;
  isLoggedIn: boolean;
  user: UserModel
}

const initialState: AuthStateModel = {
  isInitialized: false,
  isLoggedIn: undefined,
  user: undefined
};

@Injectable()
@State<AuthStateModel>({
  name: 'auth',
  defaults: initialState
})
export class AuthState implements NgxsOnInit {

  constructor(private auth: AuthService) {}

  /**
   * On initializing AuthState
   * @param dispatch
   */
  ngxsOnInit({dispatch}: StateContext<AuthStateModel>) {
    dispatch(Auth.Sync);
  }

  /**
   * Listen to authentication state and updates AuthState accordingly.
   * @param dispatch
   */
  @Action(Auth.Sync)
  sync({dispatch}: StateContext<AuthStateModel>) {
    return this.auth.user$.pipe(
      tap((user: UserModel) => dispatch(
        new Auth.PatchState({isInitialized: true, isLoggedIn: Boolean(user), user})
      )),
    )
  }

  /**
   * Open a popup to sign in with Google Provider.
   */
  @Action(Auth.SignInWithGoogle)
  signInWithGoogle({dispatch}: StateContext<AuthStateModel>) {
    return this.auth.signInWithGoogle()
      .then(() => dispatch(new Navigate(['/organizations'])));
  }

  /**
   * Sign out the current authenticated user.
   */
  @Action(Auth.SignOut)
  signOut() {
    return this.auth.signOut();
  }

  /**
   * Patch the current state.
   * Note - Since Auth.Sync never completes, then Redux DevTools won't be able to report when it changes the state.
   * Therefore, instead of directly changing its state, it will call this action.
   * @param patchState
   * @param payload
   */
  @Action(Auth.PatchState)
  patch({patchState}: StateContext<AuthStateModel>, {payload}: Auth.PatchState) {
    return patchState(payload);
  }
}
