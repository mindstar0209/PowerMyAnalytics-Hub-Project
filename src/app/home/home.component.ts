import { Component, OnInit } from '@angular/core';
import {Store} from '@ngxs/store';
import {SignInWithGoogle} from '@store/auth/auth.actions';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent  {

  constructor(private store: Store) {
  }

  signInWithGoogle() {
    this.store.dispatch(SignInWithGoogle);
  }
}
