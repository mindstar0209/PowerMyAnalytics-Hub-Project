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
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {ProgressComponent} from 'src/app/components/progress/progress.component';
import {SheetsFilterService} from '@core/services/sheets-filter/sheets-filter.service';
import {SheetsInitializationService} from '@core/services/sheets-initialization/sheets-initialization.service';

@Component({
  selector: 'app-google-sheets',
  templateUrl: './google-sheets.component.html',
  styleUrls: ['./google-sheets.component.scss'],
})
export class GoogleSheetsComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.sheets) sheetsData$: Observable<SheetsStateModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  connectionsCount = 0;
  loaderDialog: MatDialogRef<ProgressComponent>;
  user: UserModel;
  userIsOwner = false;
  sheetType = 'sheets';

  sheets: SheetModel[] = [];
  sheetsFiltered: SheetModel[] = [];

  filterSearch = '';
  filter = 'user';
  filterName = 'Used by me';
  filters: any[] = [
    {name: 'Owned by anyone', value: 'organization'},
    {name: 'Owned by me', value: 'owner'},
    {name: 'Not owned by me', value: 'ownerNot'},
    {name: 'Used by me', value: 'user'},
    {name: 'Not used by me', value: 'userNot'},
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

  openGoogleSheets() {
    window.open('https://docs.google.com/spreadsheets/u/0');
  }
}
