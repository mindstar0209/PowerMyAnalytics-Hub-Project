import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable, of} from 'rxjs';
import {OrganizationModel, OrganizationSQLDatabase} from '../../../../../../../shared/types/organization';
import {OrganizationsState} from '../../../../core/store/organizations/organizations.state';
import {AbstractControl, FormControl, FormGroup, ValidatorFn, Validators} from '@angular/forms';
import {BaseComponent} from '../../../../shared/components/base/base.component';
import {catchError, distinctUntilChanged, filter, map, switchMap, takeUntil, tap} from 'rxjs/operators';
import {MatDialog} from '@angular/material/dialog';
import {TranslocoService} from '@ngneat/transloco';
import {ConfirmDialogComponent} from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import {RemoveSQLDatabase, RemoveSQLDatabaseUsage, UpdateSQLDatabaseDetails} from '../../../../core/store/organizations/organizations.actions';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {Router} from '@angular/router';
import {AccountDialogComponent} from './components/account-dialog/account-dialog.component';
import {ConnectorUsage} from '@pma/shared/types/organization';
import {MatSnackBar} from '@angular/material/snack-bar';

export function hostValidator(): ValidatorFn {
  return (control: AbstractControl): {[key: string]: any} | null => {
    const regexDomain = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/;
    const regexIpv4 = /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)(\.|$)){4}$/;
    const regexIpv6 = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;

    if (!regexDomain.test(control.value) && !regexIpv4.test(control.value) && !regexIpv6.test(control.value)) {
      return { invalidHost: {value: true} };
    }

    return null;
  };
}

@Component({
  selector: 'app-sql',
  templateUrl: './sql.component.html',
  styleUrls: ['./sql.component.scss']
})
export class SqlComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.connectors) connectorsState$: Observable<ConnectorsStateModel>;
  usage$: Observable<ConnectorUsage[]>;

  isConnectionEditing = false;
  isConnectionDefined = false;
  isConnectionConfigured = false;
  isPlanEnterprise = false;

  form: FormGroup = new FormGroup({
    host: new FormControl(null, [Validators.required, hostValidator()]),
    database: new FormControl({value: 'pma_warehouse', disabled: true}, []),
    user: new FormControl(null, [Validators.required]),
    password: new FormControl(null, [Validators.required])
  });

  usageSelected: any[] = [];

  constructor(private dialog: MatDialog,
              private snackBar: MatSnackBar,
              private transloco: TranslocoService,
              private store: Store,
              private router: Router) {
    super();
  }

  ngOnInit(): void {
    this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged((x: OrganizationModel, y: OrganizationModel) => x.id === y.id && Boolean(x.sqlDatabase) === Boolean(y.sqlDatabase)),
      tap(() => {
        // Initialize form
        this.form.reset({database: 'pma_warehouse'});
        this.form.markAsPristine();
        this.form.controls.host.enable();
      }),
      map(org => org.sqlDatabase),
      filter(Boolean),
      tap<OrganizationSQLDatabase>(sqlDatabase => {
        // Populate form values
        this.form.patchValue({
          host: sqlDatabase.host,
          database: sqlDatabase.database,
          user: sqlDatabase.user
        });
        this.form.controls.host.disable();
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Handle configuration state
    this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged((a: OrganizationModel, b: OrganizationModel) => a.id === b.id),
      tap((organization: OrganizationModel) => {
        this.isConnectionDefined = false;
        this.isConnectionConfigured = false;
        this.isConnectionEditing = false;
        const sqlDatabase = organization.sqlDatabase;

        if (sqlDatabase && sqlDatabase.status) {
          this.isConnectionDefined = true;

          if (sqlDatabase.status.isValid) {
            this.isConnectionConfigured = true;
          }
        }
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Require Enterprise plan to configure SQL hosting
    this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged((a: OrganizationModel, b: OrganizationModel) => a.id === b.id),
      tap((organization: OrganizationModel) => {
        this.isPlanEnterprise = organization.billing.planCode.indexOf('ENT') > -1;
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    this.usage$ = this.organization$.pipe(
      map(organization => {
          const connections: ConnectorUsage[] = [];

          organization.connections.forEach((connection, accountId) => {
            Object.entries(connection.usage).forEach(([connector, usage]) => {
              Object.entries(usage).forEach(([k, date]) => {
                connections.push({
                  organizationId: organization.id,
                  accountId,
                  account: connection.data,
                  provider: connection.type,
                  connector,
                  lastUsed: new Date(date),
                  usageKey: k,
                  usageName: connection.usageNames && connector in connection.usageNames ? connection.usageNames[connector][k] : null
                });
              });
            });
          });

          return connections;
        }
      )
    );
  }

  submit() {
    const val = this.form.getRawValue();
    this.store.dispatch(new UpdateSQLDatabaseDetails(val));
  }

  removeDatabase() {
    const title = this.transloco.translate('organizations.organization.integrations.sql.removeSqlConfirm');
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title}});

    dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new RemoveSQLDatabase())),
      catchError(() => of()),
      tap(() => {
        this.isConnectionConfigured = false;
        this.isConnectionDefined = false;
        dialogRef.close();

        const messageNotify = this.transloco.translate('organizations.organization.integrations.sql.removeSqlDone');
        this.snackBar.open(messageNotify, null, {
          duration: 3000
        });
      }),
      takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
    ).subscribe();
  }

  addAccountDialog() {
    const dialogRef = this.dialog.open(AccountDialogComponent, {
      panelClass: ['account-dialog', 'main-dialog']
    });

    dialogRef.afterClosed().pipe(
      tap(() => this.router.navigate([])),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  selectUsage(usageSelected: any) {
    this.usageSelected = usageSelected;
  }

  removeUsageSelected() {
    const title = this.transloco.translate('organizations.organization.integrations.sql.removeUsageConfirm');
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title}});

    dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new RemoveSQLDatabaseUsage(this.usageSelected))),
      catchError(() => of()),
      tap(() => {
        dialogRef.close();

        this.usageSelected = [];

        const messageNotify = this.transloco.translate('organizations.organization.integrations.sql.removeUsageDone');
        this.snackBar.open(messageNotify, null, {
          duration: 3000
        });
      }),
      takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
    ).subscribe();
  }

}
