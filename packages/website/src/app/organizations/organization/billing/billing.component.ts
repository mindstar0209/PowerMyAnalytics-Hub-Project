import {Component, OnInit} from '@angular/core';
import {UserModel} from '@pma/shared/types/user';
import {Observable} from 'rxjs';
import {filter, map, tap} from 'rxjs/operators';
import {Select} from '@ngxs/store';

@Component({
  selector: 'app-billing',
  templateUrl: './billing.component.html',
  styleUrls: ['./billing.component.scss'],
})
export class BillingComponent implements OnInit {
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  isAdmin = false;

  ngOnInit(): void {
    this.user$
      .pipe(
        filter(Boolean),
        map((user: UserModel) => Boolean(user.isAdmin)),
        tap(isAdmin => (this.isAdmin = isAdmin))
      )
      .subscribe();
  }
}
