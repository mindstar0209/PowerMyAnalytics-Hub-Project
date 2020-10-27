import {AfterViewInit, Component, Input, ViewChild} from '@angular/core';
import {MatTableDataSource} from '@angular/material/table';
import {MatSort} from '@angular/material/sort';
import {GoogleAnalyticsImportModel} from '../../../../../../../../shared/types/import';
import {Select, Store} from '@ngxs/store';
import {Observable, of} from 'rxjs';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {offsetLabel} from '../../../../../../../../shared/utils/date/date';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {catchError, filter, switchMap, takeUntil, tap} from 'rxjs/operators';
import {MatDialog} from '@angular/material/dialog';
import {RemoveGoogleAnalyticsImport} from '@store/google-analytics/google-analytics.actions';
import {BaseComponent} from '@shared/components/base/base.component';
import {MatSnackBar} from '@angular/material/snack-bar';

@Component({
  selector: 'app-imports-table',
  templateUrl: './imports-table.component.html',
  styleUrls: ['./imports-table.component.scss']
})
export class ImportsTableComponent extends BaseComponent implements AfterViewInit {

  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;

  displayedColumns: string[] = ['connector', 'dataSource', 'profile', 'time', 'createdAt', 'actions'];
  dataSource: MatTableDataSource<GoogleAnalyticsImportModel>;

  // @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  @ViewChild(MatSort, {static: false}) sort: MatSort;

  private importsVal: GoogleAnalyticsImportModel[] = [];

  @Input()
  set imports(imports: GoogleAnalyticsImportModel[]) {
    this.importsVal = imports;
    this.updateDataSource();
  }

  get imports() {
    return this.importsVal;
  }

  constructor(private dialog: MatDialog, private store: Store, private snackBar: MatSnackBar) {
    super();
  }


  ngAfterViewInit() {
    this.updateDataSource();
  }

  updateDataSource() {
    this.dataSource = new MatTableDataSource(this.imports);
    // this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.dataSource.sortingDataAccessor = this.getSortingDataAccessor(this.imports);
  }

  offsetLabel(offset) {
    return offsetLabel(offset);
  }

  async remove(importId: string) {
    const dialogRef = this.dialog.open(ConfirmDialogComponent);

    const sub = dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new RemoveGoogleAnalyticsImport(importId))),
      tap(() => dialogRef.close()),
      catchError(this.handleAccountRemovalError.bind(this)),
      tap(() => dialogRef.close()),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    dialogRef.afterClosed().pipe(
      tap(() => sub.unsubscribe()),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  private handleAccountRemovalError(e: Error) {
    this.snackBar.open(e.message, null, {
      panelClass: 'danger-background',
      duration: 5000
    });

    return of(e);
  }

  private getSortingDataAccessor(imports: GoogleAnalyticsImportModel[]) {
    return (data: GoogleAnalyticsImportModel, sortHeaderId: string) => {
      switch (sortHeaderId) {
        case 'connector':
          return data.connector.type;
        case 'time':
          return data.settings.timeOffset;
        default:
          return data[sortHeaderId];
      }
    };
  }

  gaID(gaImport: GoogleAnalyticsImportModel) {
    return `a${gaImport.ga.accountId}w${gaImport.gaData.internalWebPropertyId}p${gaImport.ga.profileId}`;
  }

  openGAView(gaImport: GoogleAnalyticsImportModel) {
    window.open(`https://analytics.google.com/analytics/web/#/report-home/${this.gaID(gaImport)}`);
  }

  openGADataSource(gaImport: GoogleAnalyticsImportModel) {
    //window.open(`https://analytics.google.com/analytics/web/#/${this.gaID(gaImport)}/admin/dataimport/datasets/${gaImport.ga.dataSourceId}/records`);
    window.open(`https://analytics.google.com/analytics/web/#/trafficsources-clicks-cost/${this.gaID(gaImport)}/explorer-table-dataTable.sortColumnName=analytics.impressions&explorer-table-dataTable.sortDescending=true`);
  }
}
