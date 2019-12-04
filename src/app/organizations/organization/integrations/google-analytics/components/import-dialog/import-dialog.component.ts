import {Component, Inject, OnInit} from '@angular/core';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {Select, Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {Observable} from 'rxjs';
import {OrganizationModel} from '../../../../../../../../shared/types/organization';
import {dayMinutes, timeZoneOffset} from '../../../../../../../../functions/src/utils/date/date';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {FetchGAAccounts, FetchGADataSources, FetchGAProfiles, FetchGAProperties, FilterGAProfiles, InitializeGAImport} from '@store/google-analytics/google-analytics.actions';
import {GoogleAnalyticsStateModel} from '@store/google-analytics/google-analytics.state';
import {filter, takeUntil, tap} from 'rxjs/operators';


interface DialogData {
  importId: string;
}

@Component({
  selector: 'app-import-dialog',
  templateUrl: './import-dialog.component.html',
  styleUrls: ['./import-dialog.component.scss']
})
export class ImportDialogComponent extends BaseComponent implements OnInit {

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;
  @Select(state => state.googleAnalytics) googleAnalytics$: Observable<GoogleAnalyticsStateModel>;

  /**
   * Array of times of day in local time compared to UTC
   */
  timesOfDay: number[] = new Array(24)
    .fill(undefined)
    .map((_, i) => (i * 60 - timeZoneOffset) % (dayMinutes))
    .map(t => t > 0 ? t : t + dayMinutes); // Force it to be positive

  form: FormGroup = new FormGroup({
    accountId: new FormControl(null, [Validators.required]),
    timeOffset: new FormControl(null, [Validators.required]),
    ga: new FormGroup({
      accountId: new FormControl(null, [Validators.required]),
      webPropertyId: new FormControl(null, [Validators.required]),
      dataSourceId: new FormControl(null, [Validators.required]),
      profileId: new FormControl(null, [Validators.required])
    }),
  });

  constructor(@Inject(MAT_DIALOG_DATA) private data: DialogData,
              private dialogRef: MatDialogRef<ImportDialogComponent>,
              private store: Store) {
    super();
  }

  ngOnInit() {
    this.store.dispatch(new InitializeGAImport(this.data.importId));

    // Listen to Google Account change
    this.form.get('accountId').valueChanges.pipe(
      filter(Boolean),
      tap((accountId: string) => this.store.dispatch(new FetchGAAccounts(accountId))),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Listen to Google Analytics Account change
    this.form.get('ga.accountId').valueChanges.pipe(
      filter(Boolean),
      tap((gaAccountId: string) => this.store.dispatch(new FetchGAProperties(gaAccountId))),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Listen to Google Analytics Web Property change
    this.form.get('ga.webPropertyId').valueChanges.pipe(
      filter(Boolean),
      tap((gaWebPropertyId: string) => {
        const gaAccountId = this.form.get('ga.accountId').value;
        this.store.dispatch(new FetchGADataSources(gaAccountId, gaWebPropertyId));
        this.store.dispatch(new FetchGAProfiles(gaAccountId, gaWebPropertyId));
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Listen to Google Analytics Data Source change
    this.form.get('ga.dataSourceId').valueChanges.pipe(
      filter(Boolean),
      tap((gaDataSourceId: string) => this.store.dispatch(new FilterGAProfiles(gaDataSourceId))),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }


  close() {
    return this.dialogRef.close();
  }
}
