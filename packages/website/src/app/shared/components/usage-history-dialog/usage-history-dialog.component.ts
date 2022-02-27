import {Component, OnInit} from '@angular/core';
import {Select} from '@ngxs/store';
import {Observable} from 'rxjs';
import {filter, map, tap} from 'rxjs/operators';
import {MatDialogRef} from '@angular/material/dialog';
import {BackfillJobItem} from '@store/connectors/connectors.state';
import {UserModel} from '@pma/shared/types/user';

@Component({
  selector: 'app-usage-history-dialog',
  templateUrl: './usage-history-dialog.component.html',
  styleUrls: ['./usage-history-dialog.component.scss']
})
export class UsageHistoryDialogComponent implements OnInit {
  @Select(state => state.connectors.backfillHistory) backfillHistory$: Observable<BackfillJobItem[]>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  isAdmin = false;

  constructor(private dialogRef: MatDialogRef<UsageHistoryDialogComponent>) {
  }

  ngOnInit() {
    this.user$.pipe(
      filter(Boolean),
      map((user: UserModel) => Boolean(user.isAdmin)),
      tap(isAdmin => {
        this.isAdmin = isAdmin;
      })
    ).subscribe();
  }
}
