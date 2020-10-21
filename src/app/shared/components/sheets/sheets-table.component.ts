import {AfterViewInit, OnInit, Component, Input, ViewChild} from '@angular/core';
import {MatTableDataSource} from '@angular/material/table';
import {MatSort} from '@angular/material/sort';
import {BaseComponent} from '@shared/components/base/base.component';
import {Observable} from 'rxjs';
import {Select, Store} from '@ngxs/store';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {SheetModel} from '../../../../../shared/types/sheets';

@Component({
  selector: 'app-sheets-table',
  templateUrl: './sheets-table.component.html',
  styleUrls: ['./sheets-table.component.scss']
})
export class SheetsTableComponent extends BaseComponent implements OnInit, AfterViewInit {

  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;

  displayedColumns: string[] = [];
  private sheetsVal: SheetModel[] = [];
  dataSource: MatTableDataSource<SheetModel>;

  @ViewChild(MatSort, {static: false}) sort: MatSort;
  @Input() platform: string;
  @Input() set sheets(sheets: SheetModel[]) {
    this.sheetsVal = sheets;
    this.updateDataSource();
  }

  get sheets() {
    return this.sheetsVal;
  }

  constructor(private store: Store) {
    super();
  }

  ngOnInit() {
    this.updateColumns();
  }

  ngAfterViewInit() {
    this.updateDataSource();
  }

  updateDataSource() {
    this.dataSource = new MatTableDataSource(this.sheets);
    this.dataSource.sort = this.sort;
    this.dataSource.sortingDataAccessor = this.getSortingDataAccessor(this.sheets);
  }

  updateColumns() {
    // console.log('Sheets table, updateColumns', this.platform);
    
    // All columns: ['spreadsheetName', 'connectors', 'owner', 'createdAt', 'updatedAt', 'accessedAt','schedule', 'actions'];
    // Column 'schedule' is not supported for Excel

    switch (this.platform) {
      case 'sheets':
        this.displayedColumns = ['connectors', 'spreadsheetName', 'owner', 'schedule', 'accessedAt', 'actions'];
        break;

      case 'excel':
        this.displayedColumns = ['connectors', 'spreadsheetName', 'owner',  'accessedAt', 'actions'];
        break;
    }
  }

  private getSortingDataAccessor(sheets: SheetModel[]) {
    return (data: SheetModel, sortHeaderId: string) => {
      switch (sortHeaderId) {
        case 'spreadsheet':
          return data.spreadsheetId;
        case 'spreadsheetName':
          return data.spreadsheetName;
        case 'connectors':
          return data.connectors[0];
        case 'owner':
            return data.ownerDisplayName;
        case 'createdAt':
          return data.createdAt;
        case 'updatedAt':
          return data.updatedAt;
        case 'accessedAt':
          return data.accessedAt;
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

  openSheetExcel(sheet: SheetModel) {
    // Open online Excel document, extracting the userId from the spreadsheetId to build the URL

    const parts = sheet.spreadsheetId.split('-');

    if (parts.length === 2 && sheet.spreadsheetName !== '') {
      const userId = parts[1];
      window.open(`https://d.docs.live.net/${userId}/${sheet.spreadsheetName}`);
    }
  }

  isExcelDesktop(sheet: SheetModel): boolean {
    if (sheet.spreadsheetName && sheet.spreadsheetName.match(/^Desktop.*$/)) {
      return true;
    }
    else {
      return false;
    }
  }
}
