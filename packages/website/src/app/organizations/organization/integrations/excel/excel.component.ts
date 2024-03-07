import {Component, OnInit} from '@angular/core';
import {Select} from '@ngxs/store';
import {Observable} from 'rxjs';
import {distinctUntilChanged, filter, takeUntil, tap} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {SheetsStateModel} from '@store/sheets/sheets.state';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel} from '@pma/shared/types/organization';
import {SheetModel} from '@pma/shared/types/sheets';
import {UserModel} from '@pma/shared/types/user';
import {ProgressComponent} from 'src/app/components/progress/progress.component';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {SheetsFilterService} from '@core/services/sheets-filter/sheets-filter.service';
import {SheetsInitializationService} from '@core/services/sheets-initialization/sheets-initialization.service';

@Component({
  selector: 'app-excel',
  templateUrl: './excel.component.html',
  styleUrls: ['./excel.component.scss'],
})
export class ExcelComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.sheets) sheetsData$: Observable<SheetsStateModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  connectionsCount = 0;
  loaderDialog: MatDialogRef<ProgressComponent>;
  user: UserModel;
  userIsOwner = false;
  sheetType = 'excel';

  sheets: SheetModel[] = [];
  sheetsFiltered: SheetModel[] = [];

  filterSearch = '';
  filter = 'user';
  filterName = 'Used by me';
  filters: any[] = [
    {name: 'Used by anyone', value: 'organization'},
    {name: 'Used by me', value: 'user'},
    {name: 'Not used by me', value: 'userNot'},
    // The owner of an Excel document isn't known like it is in Google Sheets
    // {name: 'Owned by me', value: 'owner'},
    // {name: 'Not owned by me', value: 'ownerNot'},
  ];

  constructor(
    private dialog: MatDialog,
    private sheetsFilterService: SheetsFilterService,
    private sheetsInitializationService: SheetsInitializationService
  ) {
    super();
  }

  ngOnInit() {
    this.sheetsInitializationService.initializeComponent(this, this.sheetType);
  }

  filterSheets() {
    this.sheetsFiltered = this.sheetsFilterService.filterSheets(this.sheets, this.filter, this.user, this.filterSearch);
  }

  openExcelOnline() {
    window.open('https://www.office.com/launch/excel');
  }
}
