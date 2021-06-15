import {AfterViewInit, Component, Input, OnInit, ViewChild} from '@angular/core';
import {MatTableDataSource} from '@angular/material/table';
import {MatSort} from '@angular/material/sort';
import {BaseComponent} from '@shared/components/base/base.component';
import {Observable} from 'rxjs';
import {distinctUntilChanged, filter, takeUntil, tap} from 'rxjs/operators';
import {Select, Store} from '@ngxs/store';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel} from '@pma/shared/types/organization';
import {PublicUserData, UserModel} from '@pma/shared/types/user';
import {SheetModel} from '@pma/shared/types/sheets';
import {DeleteScheduledRefresh} from '@store/sheets/sheets.actions';

@Component({
  selector: 'app-sheets-table',
  templateUrl: './sheets-table.component.html',
  styleUrls: ['./sheets-table.component.scss']
})
export class SheetsTableComponent extends BaseComponent implements OnInit, AfterViewInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  displayedColumns: string[] = [];
  dataSource: MatTableDataSource<SheetModel>;
  organizationId = '';
  user: UserModel;
  usersData: PublicUserData[];
  userIsOwner = false;
  filter = 'user';
  filterName = 'Used by me';
  filters: any[] = [
    {name: 'Owned by anyone', value: 'organization'},
    {name: 'Owned by me', value: 'owner'},
    {name: 'Not owned by me', value: 'ownerNot'},
    {name: 'Used by me', value: 'user'},
    {name: 'Not used by me', value: 'userNot'}
  ];
  @ViewChild(MatSort, {static: false}) sort: MatSort;
  @Input() platform: string;
  private sheetsVal: SheetModel[] = [];

  constructor(private store: Store) {
    super();
  }

  get sheets() {
    let sheetsFiltered = this.sheetsVal;

    switch (this.filter) {
      case 'organization':
        sheetsFiltered = this.sheetsVal;
        break;

      case 'owner':
        if (this.user) {
          sheetsFiltered = this.sheetsVal.filter(s => s.spreadsheetOwner === this.user.email);
        }
        break;

      case 'ownerNot':
        if (this.user) {
          sheetsFiltered = this.sheetsVal.filter(s => s.spreadsheetOwner !== this.user.email);
        }
        break;

      case 'user':
        if (this.user) {
          sheetsFiltered = this.sheetsVal.filter(s => s.users.find(u => u === this.user.uid));
        }
        break;

      case 'userNot':
        if (this.user) {
          sheetsFiltered = this.sheetsVal.filter(s => s.users.find(u => u !== this.user.uid));
        }
        break;
    }

    return sheetsFiltered;
  }

  @Input() set sheets(sheets: SheetModel[]) {
    this.sheetsVal = sheets;
    this.updateDataSource();
  }

  ngOnInit() {
    // Current user

    this.user$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      tap((user: UserModel) => {
        this.user = user;
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Check if current user is hub owner

    this.organization$.pipe(
      filter(Boolean),
      tap((organization: OrganizationModel) => {
        this.organizationId = organization.id;

        if (this.user && this.user.uid in organization.users) {
          if (organization.users[this.user.uid] === 'owner') {
            this.userIsOwner = true;
          }
        }
      })
    ).subscribe();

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

  filterData(filterValue: string) {
    this.filter = filterValue;
    this.filterName = this.filters.find(f => f.value === filterValue).name;
    this.updateDataSource();
  }

  updateColumns() {
    // All columns: ['spreadsheetName', 'connectors', 'owner', 'createdAt', 'updatedAt', 'accessedAt','schedule', 'actions'];
    // Column 'schedule' is not supported for Excel

    switch (this.platform) {
      case 'sheets':
        this.displayedColumns = ['connectors', 'spreadsheetName', 'owner', 'schedule', 'accessedAt', 'actions'];
        break;

      case 'excel':
        this.displayedColumns = ['connectors', 'spreadsheetName', 'owner', 'accessedAt', 'actions'];
        break;
    }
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
    } else {
      return false;
    }
  }

  deleteScheduledRefresh(spreadsheetId: string) {
    this.store.dispatch(new DeleteScheduledRefresh(this.organizationId, spreadsheetId));
  }

  getConnector(connectors: any[], connector: string) {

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
}
