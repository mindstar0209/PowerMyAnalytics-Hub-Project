import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Select, Store } from '@ngxs/store';
import { Auth } from '@store/auth/auth.actions';
import { AuthStateModel } from '@store/auth/auth.state';
import { Observable } from 'rxjs';

interface NavMenu {
  title: string;
  href?: string;
  children?: NavMenu[];
}

@Component({
  selector: 'app-nav',
  templateUrl: './nav.component.html',
  styleUrls: ['./nav.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavComponent implements OnInit {

  @Select(state => state.auth) authState$: Observable<AuthStateModel>;

  menu: NavMenu[] = [
    {
      title: 'products',
      children: [
        {title: 'product_1', href: '#'},
        {title: 'product_2', href: '#'}
      ],
    },
    {
      title: 'pricing',
      href: '#',
    },
    {
      title: 'contact',
      href: '#',
    },
    {
      title: 'support',
      href: '#',
    }
  ];

  constructor(private store: Store) {
  }

  ngOnInit() {
    //
  }

  signInWithGoogle() {
    this.store.dispatch(Auth.SignInWithGoogle);
  }

  signOut() {
    this.store.dispatch(Auth.SignOut);
  }
}
