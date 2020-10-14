import {AfterViewInit, Component, Input, ViewChild} from '@angular/core';
import {MatTableDataSource} from '@angular/material/table';
import {MatSort} from '@angular/material/sort';
import {MatDialog} from '@angular/material/dialog';
import {BaseComponent} from '@shared/components/base/base.component';
import {MatSnackBar} from '@angular/material/snack-bar';
import {Observable, of} from 'rxjs';
import {catchError, filter, switchMap, takeUntil, tap} from 'rxjs/operators';
import {Select, Store} from '@ngxs/store';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {offsetLabel} from '../../../../../../../shared/utils/date/date';
import {SheetModel} from '../../../../../../../shared/types/sheets';

@Component({
  selector: 'app-sheets-table',
  templateUrl: './sheets-table.component.html',
  styleUrls: ['./sheets-table.component.scss']
})
export class SheetsTableComponent extends BaseComponent implements AfterViewInit {

  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;
  
  displayedColumns: string[] = ['spreadsheet', 'connectors', 'owner', 'createdAt', 'updatedAt', 'schedule', 'actions'];
  dataSource: MatTableDataSource<SheetModel>;

  // @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  @ViewChild(MatSort, {static: false}) sort: MatSort;

  private sheetsVal: SheetModel[] = [];

  @Input() platform: string;
  @Input() set sheets(sheets: SheetModel[]) {
    this.sheetsVal = sheets;
    this.updateDataSource();
  }

  get sheets() {
    return this.sheetsVal;
  }

  constructor(private dialog: MatDialog, private store: Store, private snackBar: MatSnackBar) {
    super();

    this.connectors$.subscribe((connectors) => { console.log('Connectors:', connectors) });
  }

  ngAfterViewInit() {
    this.updateDataSource();
  }

  updateDataSource() {
    this.dataSource = new MatTableDataSource(this.sheets);
    // this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.dataSource.sortingDataAccessor = this.getSortingDataAccessor(this.sheets);
  }

  offsetLabel(offset) {
    return offsetLabel(offset);
  }

  private getSortingDataAccessor(sheets: SheetModel[]) {
    return (data: SheetModel, sortHeaderId: string) => {
      switch (sortHeaderId) {
        case 'spreadsheet':
          return data.spreadsheetId;
        case 'connectors':
          return data.connectors[0]; // First connector used
        case 'owner':
            return data.users[0]; // First user (owner)
        case 'createdAt':
          return data.createdAt;
        case 'updatedAt':
          return data.updatedAt;
        case 'schedule':
          return data.refreshScheduleParsed;
        default:
          return data[sortHeaderId];
      }
    };
  }

  openSheetGoogle(sheet: SheetModel) {
    window.open(`https://docs.google.com/spreadsheets/d/${sheet.spreadsheetId}/edit`);
  }
}
