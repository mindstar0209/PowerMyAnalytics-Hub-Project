import {AfterViewInit, Component, EventEmitter, Input, OnInit, Output, ViewChild} from '@angular/core';
import {MatTableDataSource} from '@angular/material/table';
import {MatSort} from '@angular/material/sort';
import {Select, Store} from '@ngxs/store';
import {Observable, of} from 'rxjs';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {BaseComponent} from '@shared/components/base/base.component';
import {MatPaginator} from '@angular/material/paginator';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {catchError, filter, switchMap, takeUntil, tap} from 'rxjs/operators';
import {MatDialog} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';
import {RemoveAccountUsage} from '@store/providers/providers.actions';
import {ConnectorUsage} from '@pma/shared/types/organization';
import {Router} from '@angular/router';

@Component({
  selector: 'app-accounts',
  templateUrl: './accounts.component.html',
  styleUrls: ['./accounts.component.scss']
})
export class AccountsComponent extends BaseComponent implements OnInit, AfterViewInit {
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;

  displayedColumns: string[] = ['connector', 'lastUsed', 'empty', 'actions'];
  dataSource: MatTableDataSource<ConnectorUsage>;

  @Input() isAccountSelectionAllowed = false;
  @Output() selectUsageForAccount: EventEmitter<{accountId: string, usageSelected: any}> = new EventEmitter();

  @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  @ViewChild(MatSort, {static: false}) sort: MatSort;

  usageValue: ConnectorUsage[] = [];
  usageSelected: any[];

  constructor(private store: Store,
              private snackBar: MatSnackBar,
              private transloco: TranslocoService,
              private dialog: MatDialog,
              private router: Router) {
    super();
  }

  get usage() {
    return this.usageValue;
  }

  @Input()
  set usage(usage: ConnectorUsage[]) {
    this.usageValue = usage;
    this.usageSelected = [];
    this.updateDataSource();
  }

  @Input() isMultipleConnectors: boolean;
  @Output() toggleAccountDetail = new EventEmitter<string[]>();

  ngOnInit() {
  }

  ngAfterViewInit() {
    this.updateDataSource();
  }

  updateDataSource() {
    this.dataSource = new MatTableDataSource(this.usage);
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;
    this.dataSource.sortingDataAccessor = this.getSortingDataAccessor();
  }

  private getSortingDataAccessor() {
    return (data: ConnectorUsage, sortHeaderId: string) => {
      switch (sortHeaderId) {
        case 'account':
          return data.account.displayName;
        default:
          return data[sortHeaderId];
      }
    };
  }

  selectUsageItem(isChecked: boolean, accountId: string, type: string, usageKey: string, usageName: string) {
    if (isChecked) {
      this.usageSelected.push({accountId, type, usageKey, usageName});
    } else {
      this.usageSelected = this.usageSelected.filter(u => !(u.accountId === accountId && u.type === type && u.usageKey === usageKey));
    }

    this.selectUsageForAccount.emit({accountId, usageSelected: this.usageSelected});
  }
}
