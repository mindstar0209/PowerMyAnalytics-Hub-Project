import {Component, Inject, OnDestroy, OnInit} from '@angular/core';
import {AbstractControl, FormControl, FormGroup, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {Select, Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {combineLatest, Observable} from 'rxjs';
import {OrganizationModel, OrganizationModelConnection} from '@pma/shared/types/organization';
import {offsetLabel} from '@pma/shared/utils/date/date';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {
  ChangeGoogleAnalyticsImportField,
  CreateGoogleAnalyticsImport,
  FetchGAAccounts,
  FetchGADataSources,
  FetchGAProfiles,
  FetchGAProperties,
  FilterGAProfiles,
  InitializeGAImport,
  InitializeGAImportConnectorConfig,
  ResetGAImportForm,
  UpdateGoogleAnalyticsImport,
} from '@store/google-analytics/google-analytics.actions';
import {GoogleAnalyticsStateModel} from '@store/google-analytics/google-analytics.state';
import {distinctUntilChanged, filter, first, map, startWith, takeUntil, tap, withLatestFrom} from 'rxjs/operators';
import {OpenOAuthWindow} from '@store/providers/providers.actions';
import {ConnectorModel} from '@pma/shared/types/connector/connector.model';
import {isEqual} from 'lodash';

interface DialogData {
  importId: string;
}

@Component({
  selector: 'app-import-dialog',
  templateUrl: './import-dialog.component.html',
  styleUrls: ['./import-dialog.component.scss'],
})
export class ImportDialogComponent extends BaseComponent implements OnInit, OnDestroy {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;
  @Select(state => state.googleAnalytics) googleAnalytics$: Observable<GoogleAnalyticsStateModel>;
  connections$: Observable<OrganizationModelConnection[]>;
  availableConnectors$: Observable<ConnectorModel[]>;
  /**
   * Array of times of day in local time compared to UTC
   */
  timesOfDay: number[] = new Array(24).fill(undefined).map((_, i) => i * 60);
  configGroup: FormGroup = new FormGroup({});

  form: FormGroup = new FormGroup({
    account: new FormControl(undefined, [Validators.required]),
    ga: new FormGroup({
      accountId: new FormControl(null, [Validators.required]),
      webPropertyId: new FormControl(null, [Validators.required]),
      dataSourceId: new FormControl(null, [Validators.required]),
      profileId: new FormControl(null, [Validators.required]),
    }),
    connector: new FormGroup({
      type: new FormControl(null, [Validators.required]),
      accountId: new FormControl(null, [Validators.required]),
      config: this.configGroup,
    }),
    settings: new FormGroup({
      timeOffset: new FormControl(null, [Validators.required]),
      defaultSource: new FormControl(null, [Validators.required]),
      defaultMedium: new FormControl(null, [Validators.required]),
    }),
  });
  // @ts-ignore AB Test
  isLinearABTest = window.gaLinear || false;
  private importId: string;

  // Support
  urlSupportDataImport = 'https://support.powermyanalytics.com/portal/kb/articles/data-import-data-sets';

  constructor(
    @Inject(MAT_DIALOG_DATA) private data: DialogData,
    private dialogRef: MatDialogRef<ImportDialogComponent>,
    private store: Store
  ) {
    super();

    this.importId = this.data.importId;
  }

  enableDisable(ctrl: AbstractControl, disabled) {
    if (ctrl.disabled === Boolean(disabled)) {
      return;
    }

    if (disabled) {
      ctrl.disable();
    } else {
      ctrl.enable();
    }
  }

  updateFormFromStore() {
    this.googleAnalytics$
      .pipe(
        filter(state => state.isImportInitialized),
        first(),
        map(state => state.import.settingsForm.model),
        tap(model => {
          this.form.patchValue(model);
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  manageFormEnabledDisabled() {
    this.googleAnalytics$
      .pipe(
        tap(analytics => {
          const account = this.form.get('account');
          if (analytics.accounts.length === 1 && account.value !== analytics.accounts[0].id) {
            account.setValue(analytics.accounts[0].id);
          }
          this.enableDisable(account, analytics.accounts.length === 1);

          this.enableDisable(this.form.get('ga.accountId'), !analytics.import.gaAccounts);
          this.enableDisable(this.form.get('ga.webPropertyId'), !analytics.import.gaProperties);
          // console.log(analytics.import.gaProperties);

          this.enableDisable(
            this.form.get('ga.dataSourceId'),
            !analytics.import.gaDataSources || !analytics.import.gaProfiles
          );
          this.enableDisable(this.form.get('ga.profileId'), !analytics.import.gaFilteredProfiles);
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  formFieldsChange() {
    // Listen to Google Account change
    this.form
      .get('account')
      .valueChanges.pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((account: string) => this.store.dispatch(new FetchGAAccounts(account))),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Listen to Google Analytics Account change
    this.form
      .get('ga.accountId')
      .valueChanges.pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((gaAccountId: string) => {
          this.form.get('ga.webPropertyId').setValue(null);
          this.form.get('ga.profileId').setValue(null);
          this.form.get('ga.dataSourceId').setValue(null);

          this.store.dispatch(new FetchGAProperties(gaAccountId));
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    const accountId$ = this.form.get('ga.accountId').valueChanges;
    const webPropertyId$ = this.form.get('ga.webPropertyId').valueChanges;

    // Listen to Google Analytics Web Property change
    combineLatest([accountId$, webPropertyId$])
      .pipe(
        filter(([accountId, webPropertyId]) => Boolean(accountId && webPropertyId)),
        distinctUntilChanged((a: Array<string>, b: Array<string>) => isEqual(a, b)),
        tap(([gaAccountId, gaWebPropertyId]) => {
          this.store.dispatch(new FetchGADataSources(gaAccountId, gaWebPropertyId));
          this.store.dispatch(new FetchGAProfiles(gaAccountId, gaWebPropertyId));
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Listen to Google Analytics Data Source change
    this.form
      .get('ga.dataSourceId')
      .valueChanges.pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((gaDataSourceId: string) => this.store.dispatch(new FilterGAProfiles(gaDataSourceId))),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  ngOnInit() {
    this.updateFormFromStore();
    this.manageFormEnabledDisabled();
    this.formFieldsChange();

    this.store.dispatch(new InitializeGAImport(this.data.importId));

    const connectorType = this.form.get('connector.type');
    const connectorAccount = this.form.get('connector.accountId');

    // Listen to Connector type changed
    connectorType.valueChanges
      .pipe(
        distinctUntilChanged(),
        tap(() => Object.keys(this.configGroup.controls).forEach(c => this.configGroup.removeControl(c))),
        // tap(() => connectorAccount.reset()), // Reset connector account ID // TODO not do on edit
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    this.availableConnectors$ = combineLatest([this.organization$, this.connectors$]).pipe(
      filter(([organization, connectorsState]) => Boolean(organization && connectorsState)),
      map(([organization, connectorsState]: [OrganizationModel, ConnectorsStateModel]) => {
        const types = new Set(Array.from(organization.connections.values()).map(c => c.type));
        return connectorsState.collection.filter(connector => types.has(connector.provider));
      }),
      tap(connectors => {
        if (connectors.length === 1) {
          this.form.get('connector.type').setValue(connectors[0].type);
        }
      }),
      startWith([])
    );

    this.connections$ = combineLatest([this.organization$, connectorType.valueChanges, this.connectors$]).pipe(
      filter(([_, type, connectorsState]) => type in connectorsState.entities),
      // Get provider type form connector type
      map(([organization, type, connectorsState]): [OrganizationModel, string] => [
        organization,
        connectorsState.entities[type].provider,
      ]),
      // Filter connections by provider type
      map(([organization, type]) => Array.from(organization.connections.values()).filter(c => c.type === type)),
      startWith([])
    );

    // Listen to Connector account changed
    connectorAccount.valueChanges
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        withLatestFrom(this.organization$),
        tap(([accountId, organization]: [string, OrganizationModel]) =>
          this.store.dispatch(new InitializeGAImportConnectorConfig(accountId, organization.id))
        ),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Listen to all changes and log them
    this.listenToChanges(this.form);
  }

  ngOnDestroy() {
    super.ngOnDestroy();
    this.store.dispatch(new ResetGAImportForm());
  }

  listenToChanges(formGroup: FormGroup, prevText: string = '') {
    Object.entries(formGroup.controls).forEach(([key, formCtrl]) => {
      if (formCtrl instanceof FormGroup) {
        this.listenToChanges(formCtrl, prevText + key + '.');
      } else {
        formCtrl.valueChanges
          .pipe(
            tap(value => {
              this.log(prevText + key, value);
            }),
            takeUntil(this.ngUnsubscribe)
          )
          .subscribe();
      }
    });
  }

  offsetLabel(offset: number) {
    return offsetLabel(offset);
  }

  connectionLabel(connection: OrganizationModelConnection) {
    let label = connection.data.displayName;
    if (connection.data.email) {
      label += ` (${connection.data.email})`;
    }

    return label;
  }

  addGoogleAccount() {
    const organizationId = this.store.snapshot().organizations.selectedId;
    this.store.dispatch(new OpenOAuthWindow('google', organizationId));
  }

  log(field: string, value: any) {
    this.store.dispatch(new ChangeGoogleAnalyticsImportField(field, value));
  }

  submit() {
    let action;
    if (!this.importId) {
      const organizationId = this.store.snapshot().organizations.selectedId;
      action = new CreateGoogleAnalyticsImport(organizationId);
    } else {
      action = new UpdateGoogleAnalyticsImport(this.importId);
    }

    this.store
      .dispatch(action)
      .pipe(first(), tap(this.close.bind(this)), takeUntil(this.ngUnsubscribe))
      .subscribe();
  }

  close() {
    return this.dialogRef.close();
  }
}
