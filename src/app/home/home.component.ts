import {Component} from '@angular/core';
import {Store} from '@ngxs/store';
import {SignInWithGoogle} from '@store/auth/auth.actions';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent {

  constructor(private store: Store) {
    // Sign in automatically if came to be redirected from here
    if (sessionStorage.getItem('afterLogin')) {
      this.signInWithGoogle(false);
    }
  }

  signInWithGoogle(popup = true) {
    this.store.dispatch(new SignInWithGoogle(popup));
  }
}
