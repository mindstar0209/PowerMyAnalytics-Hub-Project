import {Component, OnDestroy, OnInit} from '@angular/core';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable, of} from 'rxjs';
import {catchError, distinctUntilChanged, filter, map, startWith, switchMap, takeUntil, tap} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel, OrganizationModelConnection} from '@pma/shared/types/organization';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {ConnectorModel} from '@pma/shared/types/connector/connector.model';
import {SqlStateModel} from '@store/sql/sql.state';
import {GetConnectorConfig, InitializeConnectorConfig} from 'src/app/core/store/sql/sql.actions';
import {ConfirmDialogComponent} from 'src/app/shared/components/confirm-dialog/confirm-dialog.component';
import {TranslocoService} from '@ngneat/transloco';
import {AddAccountUsage} from 'src/app/core/store/providers/providers.actions';
import {UpdateUsage} from 'src/app/core/store/organizations/organizations.actions';

@Component({
  selector: 'app-account-dialog',
  templateUrl: './account-dialog.component.html',
  styleUrls: ['./account-dialog.component.scss'],
})
export class AccountDialogComponent extends BaseComponent implements OnInit, OnDestroy {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;
  @Select(state => state.sql) sql$: Observable<SqlStateModel>;

  connections$: Observable<OrganizationModelConnection[]>;
  availableConnectors$: Observable<ConnectorModel[]>;

  configGroup: FormGroup = new FormGroup({});
  connectorConfigOptions: any[] = [];

  form: FormGroup = new FormGroup({
    type: new FormControl(null, [Validators.required]),
    accountId: new FormControl(null, [Validators.required]),
    config: this.configGroup,
  });

  translationPathRoot = 'organizations.organization.integrations.sql.';
  organizationId: string;
  subAccountKey: string;
  isUpdateAccountsDirectly = false;

  constructor(
    private dialogRef: MatDialogRef<AccountDialogComponent>,
    private store: Store,
    private snackBar: MatSnackBar,
    private dialog: MatDialog,
    private transloco: TranslocoService
  ) {
    super();
  }

  ngOnInit() {
    const connectorType = this.form.get('type');
    const connectorAccount = this.form.get('accountId');

    this.store.dispatch(new InitializeConnectorConfig());

    // Get connectors for the organization. If there is only one connector for the organization, select it immediatley
    this.availableConnectors$ = combineLatest([this.organization$, this.connectors$]).pipe(
      filter(([organization, connectorsState]) => Boolean(organization && connectorsState)),
      map(([organization, connectorsState]: [OrganizationModel, ConnectorsStateModel]) => {
        this.organizationId = organization.id;
        const types = new Set(Array.from(organization.connections.values()).map(c => c.type));
        return connectorsState.collection.filter(connector => types.has(connector.provider));
      }),
      tap(connectors => {
        if (connectors.length === 1) {
          this.form.get('type').setValue(connectors[0].type);
        }
      }),
      startWith([])
    );

    // When the connector changes clear the selected account and its configuration
    connectorType.valueChanges
      .pipe(
        distinctUntilChanged(),
        tap(() => {
          this.store.dispatch(new InitializeConnectorConfig());
          connectorAccount.reset();
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Get organization accounts for the selected connector type
    this.connections$ = combineLatest([this.organization$, connectorType.valueChanges, this.connectors$]).pipe(
      filter(([_, type, connectorsState]) => type in connectorsState.entities),
      // Get provider type from connector type
      map(([organization, type, connectorsState]): [OrganizationModel, string] => [
        organization,
        connectorsState.entities[type].provider,
      ]),
      // Filter connections by provider type
      map(([organization, type]) => Array.from(organization.connections.values()).filter(c => c.type === type)),
      startWith([])
    );

    // Get sub-accounts for the selected account (if sub-accounts exist)
    combineLatest([this.organization$, connectorType.valueChanges, connectorAccount.valueChanges, this.connectors$])
      .pipe(
        filter(([organization, type, accountId, connectorsState]) => Boolean(organization && type && accountId)),
        distinctUntilChanged(),
        tap(
          ([organization, type, accountId, connectorsState]: [
            OrganizationModel,
            string,
            string,
            ConnectorsStateModel
          ]) => {
            // console.log('Get account config for:', type, accountId, connectorsState.entities[type].subAccountKey);
            this.configGroup.reset();
            this.subAccountKey = null;

            if (connectorsState.entities[type].subAccountKey) {
              this.subAccountKey = connectorsState.entities[type].subAccountKey;
              this.store.dispatch(new GetConnectorConfig(type, accountId, organization.id));
            }
          }
        ),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Get sub-account options
    this.sql$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        filter((sql: SqlStateModel) => Boolean(sql.isInitialized && sql.connectorConfig)),
        tap((sql: SqlStateModel) => {
          // Sub-account configuration is the first non-info configuration item
          const configExcludingInfo = sql.connectorConfig.filter(f => !['INFO', 'INFO_LIST'].includes(f.type));
          const connectorConfigAccount =
            configExcludingInfo.length > 0 && configExcludingInfo[0].name !== 'currency'
              ? configExcludingInfo[0]
              : null;
          if (connectorConfigAccount) {
            this.connectorConfigOptions = connectorConfigAccount.options;
          } else {
            this.connectorConfigOptions = [];
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  ngOnDestroy() {
    super.ngOnDestroy();
  }

  connectionLabel(connection: OrganizationModelConnection) {
    let label = connection.data.displayName;
    if (connection.data.email) {
      label += ` (${connection.data.email})`;
    }

    return label;
  }

  isFormValid(): boolean {
    const isValidAccountConfig = Object.keys(this.configGroup.controls).length === 0 || this.configGroup.valid;
    return this.form.valid && isValidAccountConfig;
  }

  submit() {
    // Set account
    const connectorType = this.form.get('type').value;
    const connectorAccount = this.form.get('accountId').value;

    // Set sub-accounts
    let connectorConfigKeys = [];
    let connectorConfigNames = [];

    if (this.configGroup.controls && this.subAccountKey && this.subAccountKey in this.configGroup.controls) {
      // Get array of config values
      connectorConfigKeys = this.configGroup.controls[this.subAccountKey].value;
      if (!Array.isArray(connectorConfigKeys)) {
        connectorConfigKeys = [connectorConfigKeys];
      }

      connectorConfigNames = connectorConfigKeys.map(accountKey => {
        const option = this.connectorConfigOptions.find(o => o.value === accountKey);
        return option ? option.label : null;
      });
    } else {
      // There are no sub-accounts for the account, so simply use the accountID as the uage key
      const usageKey = connectorAccount.replace(connectorType + '-', '');
      connectorConfigKeys.push(usageKey);
    }

    // Add accounts
    // console.log('SQL usage:', connectorType, connectorAccount, this.subAccountKey, connectorConfigKeys, connectorConfigNames);
    const confirmTitle = this.transloco.translate(this.translationPathRoot + 'addAccountsConfirm');
    const confirmMessage = this.transloco.translate(this.translationPathRoot + 'addAccountsConfirmMessage');

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title: confirmTitle, content: confirmMessage}});
    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => {
          if (this.isUpdateAccountsDirectly) {
            // Add account usage directly to Firestore. This requires updating the Firestore rules to allow multiple updates to the organization.connections subcollection
            return this.store.dispatch(
              new AddAccountUsage(
                this.organizationId,
                connectorAccount,
                connectorType,
                this.subAccountKey,
                connectorConfigKeys,
                connectorConfigNames
              )
            );
          } else {
            // Add account usage via organizations HTTP endpoint
            const usage = {
              type: connectorType,
              accountId: connectorAccount,
              usageKeys: connectorConfigKeys,
              usageNames: connectorConfigNames,
            };

            // console.log('UpdateUsage:', usage);
            return this.store.dispatch(new UpdateUsage(usage));
          }
        }),
        tap(() => {
          const messageNotify = this.transloco.translate(this.translationPathRoot + 'addAccountsDone');
          this.snackBar.open(messageNotify, null, {
            duration: 3000,
          });
        }),
        catchError(this.handleError.bind(this)),
        tap(() => {
          dialogRef.close();
          this.dialogRef.close();
        }),
        takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
      )
      .subscribe();
  }

  private handleError(e: Error) {
    this.snackBar.open(e.message, null, {
      panelClass: 'color-background-warn',
      duration: 5000,
    });

    return of(e);
  }

  close() {
    return this.dialogRef.close();
  }
}
