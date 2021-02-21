import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable, of} from 'rxjs';
import {OrganizationModel, OrganizationSQLDatabase} from '../../../../../../../shared/types/organization';
import {OrganizationsState} from '../../../../core/store/organizations/organizations.state';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {BaseComponent} from '../../../../shared/components/base/base.component';
import {catchError, distinctUntilChanged, filter, map, switchMap, takeUntil, tap} from 'rxjs/operators';
import {MatDialog} from '@angular/material/dialog';
import {TranslocoService} from '@ngneat/transloco';
import {ConfirmDialogComponent} from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import {RemoveSQLDatabase, UpdateSQLDatabaseDetails} from '../../../../core/store/organizations/organizations.actions';

@Component({
  selector: 'app-sql',
  templateUrl: './sql.component.html',
  styleUrls: ['./sql.component.scss']
})
export class SqlComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  form: FormGroup = new FormGroup({
    host: new FormControl(null, [Validators.required]),
    database: new FormControl({value: 'pma_warehouse', disabled: true}, []),
    user: new FormControl(null, [Validators.required]),
    password: new FormControl(null, [Validators.required])
  });

  constructor(private dialog: MatDialog,
              private transloco: TranslocoService,
              private store: Store) {
    super();
  }

  ngOnInit(): void {
    this.organization$.pipe(
      distinctUntilChanged((x, y) => x.id === y.id && Boolean(x.sqlDatabase) === Boolean(y.sqlDatabase)),
      tap(() => {
        this.form.reset({database: 'pma_warehouse'});
        this.form.markAsPristine();
        this.form.controls.host.enable();
      }),
      map(org => org.sqlDatabase),
      filter(Boolean),
      tap<OrganizationSQLDatabase>(sqlDatabase => {
        this.form.patchValue({
          host: sqlDatabase.host,
          database: sqlDatabase.database,
          user: sqlDatabase.user
        });
        this.form.controls.host.disable();
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  submit() {
    const val = this.form.getRawValue();
    this.store.dispatch(new UpdateSQLDatabaseDetails(val));
  }

  removeDatabase() {
    const title = this.transloco.translate('organizations.organization.integrations.sql.form.submit.remove');
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title}});

    dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new RemoveSQLDatabase())),
      catchError(() => of()),
      tap(() => dialogRef.close()),
      takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
    ).subscribe();
  }
}
