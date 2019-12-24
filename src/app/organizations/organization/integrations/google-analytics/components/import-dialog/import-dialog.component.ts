import {Component, Inject, OnInit} from '@angular/core';
import {AbstractControl, FormControl, FormGroup, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {Select, Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationsState, OrganizationsStateModel} from '@store/organizations/organizations.state';
import {combineLatest, Observable} from 'rxjs';
import {OrganizationModel, OrganizationModelConnection} from '../../../../../../../../shared/types/organization';
import {dayMinutes, timeZoneOffset} from '../../../../../../../../shared/utils/date/date';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {CreateGoogleAnalyticsImport, FetchGAAccounts, FetchGADataSources, FetchGAProfiles, FetchGAProperties, FilterGAProfiles, InitializeGAImport, InitializeGAImportConnectorConfig, UpdateGoogleAnalyticsImport} from '@store/google-analytics/google-analytics.actions';
import {GoogleAnalyticsStateModel} from '@store/google-analytics/google-analytics.state';
import {filter, first, map, startWith, takeUntil, tap, withLatestFrom} from 'rxjs/operators';
import {OpenOAuthWindow} from '@store/providers/providers.actions';
import {DocumentReference} from '@angular/fire/firestore';


interface DialogData {
  importId: string;
}

@Component({
  selector: 'app-import-dialog',
  templateUrl: './import-dialog.component.html',
  styleUrls: ['./import-dialog.component.scss']
})
export class ImportDialogComponent extends BaseComponent implements OnInit {

  private importId: string;

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;
  @Select(state => state.googleAnalytics) googleAnalytics$: Observable<GoogleAnalyticsStateModel>;

  connections$: Observable<OrganizationModelConnection[]>;

  /**
   * Array of times of day in local time compared to UTC
   */
  timesOfDay: number[] = new Array(24)
    .fill(undefined)
    .map((_, i) => (i * 60 - timeZoneOffset) % (dayMinutes))
    .map(t => t > 0 ? t : t + dayMinutes); // Force it to be positive

  configGroup: FormGroup = new FormGroup({});

  form: FormGroup = new FormGroup({
    account: new FormControl(undefined, [Validators.required]),
    ga: new FormGroup({
      accountId: new FormControl(null, [Validators.required]),
      webPropertyId: new FormControl(null, [Validators.required]),
      dataSourceId: new FormControl(null, [Validators.required]),
      profileId: new FormControl(null, [Validators.required])
    }),
    connector: new FormGroup({
      type: new FormControl(null, [Validators.required]),
      accountId: new FormControl(null, [Validators.required]),
      config: this.configGroup
    }),
    settings: new FormGroup({
      timeOffset: new FormControl(null, [Validators.required]),
      defaultSource: new FormControl(null, [Validators.required]),
      defaultMedium: new FormControl(null, [Validators.required])
    }),
  });


  constructor(@Inject(MAT_DIALOG_DATA) private data: DialogData,
              private dialogRef: MatDialogRef<ImportDialogComponent>,
              private store: Store) {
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

  ngOnInit() {
    console.log(this.data.importId);
    this.store.dispatch(new InitializeGAImport(this.data.importId));

    // // Initialize Form
    // this.googleAnalytics$.pipe(
    //   filter(state => state.isImportInitialized),
    //   first(),
    //   map(state => state.import.settingsForm.model),
    //   tap(model => this.form.patchValue(model)),
    //   takeUntil(this.ngUnsubscribe)
    // ).subscribe();
    //
    //
    // this.googleAnalytics$.pipe(
    //   tap((analytics) => {
    //     const account = this.form.get('account');
    //     if (analytics.accounts.length === 1 && account.value !== analytics.accounts[0].id) {
    //       account.setValue(analytics.accounts[0].id);
    //     }
    //     this.enableDisable(account, analytics.accounts.length === 1);
    //
    //     this.enableDisable(this.form.get('ga.accountId'), !analytics.import.gaAccounts);
    //     this.enableDisable(this.form.get('ga.webPropertyId'), !analytics.import.gaProperties);
    //     this.enableDisable(this.form.get('ga.dataSourceId'), !analytics.import.gaDataSources || !analytics.import.gaProfiles);
    //     this.enableDisable(this.form.get('ga.profileId'), !analytics.import.gaFilteredProfiles);
    //   }),
    //   takeUntil(this.ngUnsubscribe)
    // ).subscribe();
    //
    // // Listen to Google Account change
    // this.form.get('account').valueChanges.pipe(
    //   filter(Boolean),
    //   tap((account: string) => this.store.dispatch(new FetchGAAccounts(account))),
    //   takeUntil(this.ngUnsubscribe)
    // ).subscribe();
    //
    // // Listen to Google Analytics Account change
    // this.form.get('ga.accountId').valueChanges.pipe(
    //   filter(Boolean),
    //   tap((gaAccountId: string) => this.store.dispatch(new FetchGAProperties(gaAccountId))),
    //   takeUntil(this.ngUnsubscribe)
    // ).subscribe();
    //
    // // Listen to Google Analytics Web Property change
    // this.form.get('ga.webPropertyId').valueChanges.pipe(
    //   filter(Boolean),
    //   tap((gaWebPropertyId: string) => {
    //     const gaAccountId = this.form.get('ga.accountId').value;
    //     this.store.dispatch(new FetchGADataSources(gaAccountId, gaWebPropertyId));
    //     this.store.dispatch(new FetchGAProfiles(gaAccountId, gaWebPropertyId));
    //   }),
    //   takeUntil(this.ngUnsubscribe)
    // ).subscribe();
    //
    // // Listen to Google Analytics Data Source change
    // this.form.get('ga.dataSourceId').valueChanges.pipe(
    //   filter(Boolean),
    //   tap((gaDataSourceId: string) => this.store.dispatch(new FilterGAProfiles(gaDataSourceId))),
    //   takeUntil(this.ngUnsubscribe)
    // ).subscribe();
    //
    //
    // const connectorType = this.form.get('connector.type');
    // const connectorAccount = this.form.get('connector.accountId');
    //
    // // Listen to connector type changed to filter accounts
    //
    // this.connections$ = combineLatest([this.organization$, connectorType.valueChanges, this.connectors$]).pipe(
    //   // Get provider type form connector type
    //   map(([organization, type, connectorsState]): [OrganizationModel, string] => [organization, connectorsState.entities[type].provider]),
    //   // Filter connections by provider type
    //   map(([organization, type]) => Array.from(organization.connections.values()).filter(c => c.type === type)),
    //   startWith([])
    // );
    //
    // // Listen to Connector type changed
    // connectorType.valueChanges.pipe(
    //   tap(() =>         Object.keys(this.configGroup.controls).forEach(c => this.configGroup.removeControl(c))),
    //   tap(() => connectorAccount.reset()), // Reset connector account ID
    //   takeUntil(this.ngUnsubscribe)
    // ).subscribe();
    //
    // // Listen to Connector account changed
    // connectorAccount.valueChanges.pipe(
    //   filter(Boolean),
    //   withLatestFrom(this.organization$),
    //   tap(([accountId, organization]: [string, OrganizationModel]) =>
    //     this.store.dispatch(new InitializeGAImportConnectorConfig(connectorType.value, accountId, organization.id))),
    //   takeUntil(this.ngUnsubscribe)
    // ).subscribe();
  }

  offsetLabel(hour: number) {
    const h = (hour % 12) || 12;
    const a = hour >= 12 ? 'pm' : 'am';

    return h + ':00 ' + a;
  }

  addGoogleAccount() {
    const organizationId = this.store.snapshot().organizations.selectedId;
    this.store.dispatch(new OpenOAuthWindow('google', organizationId));
  }

  submit() {
    if(!this.importId) {
      const organizationId = this.store.snapshot().organizations.selectedId;
      this.store.dispatch(new CreateGoogleAnalyticsImport(organizationId)).pipe(
        tap(console.log),
        filter(Boolean),
        tap((importRef: DocumentReference) => alert(importRef.id))
      );
    } else {
      this.store.dispatch(new UpdateGoogleAnalyticsImport(this.importId));
    }
  }

  close() {
    return this.dialogRef.close();
  }
}
