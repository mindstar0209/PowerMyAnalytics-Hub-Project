import {Component, OnInit, ViewChild} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable, of} from 'rxjs';
import {catchError, distinctUntilChanged, filter, switchMap, takeUntil, tap} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {UserModel} from '@pma/shared/types/user';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel, OrganizationTokenModel} from '@pma/shared/types/organization';
import {TranslocoService} from '@ngneat/transloco';
import {v4 as uuid} from 'uuid';
import {StreamApiTokens, CreateApiToken, DeleteApiToken} from '@core/store/organizations/organizations.actions';
import {MatTableDataSource} from '@angular/material/table';
import {MatSort} from '@angular/material/sort';
import {MatSnackBar} from '@angular/material/snack-bar';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {ProgressComponent} from 'src/app/components/progress/progress.component';

interface APIEndpoint {
  type: 'GET' | 'POST';
  url: string;
  title: string;
}

@Component({
  selector: 'app-api',
  templateUrl: './api.component.html',
  styleUrls: ['./api.component.scss'],
})
export class ApiComponent extends BaseComponent implements OnInit {
  @Select(state => state.auth.user) userState$: Observable<UserModel>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.organizations.tokens) organizationTokens$: Observable<OrganizationTokenModel[]>;

  loaderDialog: MatDialogRef<ProgressComponent>;

  translationPathRoot = 'organizations.organization.integrations.api.';
  organizationId: string;
  isPlanEnterprise = false;
  urlAPI = 'https://app.swaggerhub.com/apis/DEV_62/PowerMyAnalytics/1.0.1';

  // Organization tokens for Enterprise customers
  @ViewChild(MatSort, {static: false}) sort;
  dataSource: MatTableDataSource<OrganizationTokenModel>;
  displayedColumns: string[] = ['apiToken', 'createdAt', 'actions'];

  constructor(
    private store: Store,
    private transloco: TranslocoService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog
  ) {
    super();
  }

  ngOnInit() {
    this.loaderDialog = this.dialog.open(ProgressComponent, {
      disableClose: true,
      panelClass: 'custom-loading-dialog',
    });
    setTimeout(() => {
      if (this.loaderDialog) {
        this.loaderDialog.close();
      }
    }, 5000);
    this.organization$
      .pipe(
        filter(Boolean),
        distinctUntilChanged((a: OrganizationModel, b: OrganizationModel) => a.id === b.id),
        tap((organization: OrganizationModel) => {
          this.organizationId = organization.id;
          this.isPlanEnterprise = organization.billing.planCode.indexOf('ENT') > -1;

          if (this.isPlanEnterprise) {
            this.store.dispatch(StreamApiTokens);
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    this.organizationTokens$
      .pipe(
        distinctUntilChanged(),
        filter(Boolean),
        tap((tokens: OrganizationTokenModel[]) => {
          // console.log('Tokens:', tokens);
          this.dataSource = new MatTableDataSource(tokens);
          this.dataSource.sort = this.sort;
          this.dataSource.sortingDataAccessor = this.getSortingDataAccessor();
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
    this.loaderDialog.close();
  }

  private getSortingDataAccessor() {
    return (data: OrganizationTokenModel, sortHeaderId: string) => {
      switch (sortHeaderId) {
        case 'id':
          return data.id;
        case 'apiToken':
          return data.apiToken;
        case 'createdAt':
          return data.createdAt;
        default:
          return data[sortHeaderId];
      }
    };
  }

  tokenAdd() {
    const apiToken = uuid();
    this.store.dispatch(new CreateApiToken(this.organizationId, apiToken));
  }

  tokenDelete(token: OrganizationTokenModel) {
    const title = this.transloco.translate(this.translationPathRoot + 'tokenDeleteConfirm');
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title}});

    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => this.store.dispatch(new DeleteApiToken(token.id))),
        tap(() => {
          dialogRef.close();
          const messageNotify = this.transloco.translate(this.translationPathRoot + 'tokenDeleteDone');
          this.snackBar.open(messageNotify, null, {duration: 3000});
        }),
        catchError(this.handleError.bind(this)),
        tap(() => dialogRef.close()),
        takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
      )
      .subscribe();
  }

  private handleError(e: Error) {
    this.snackBar.open(e.message, null, {
      panelClass: 'danger-background',
      duration: 5000,
    });

    return of(e);
  }
}
