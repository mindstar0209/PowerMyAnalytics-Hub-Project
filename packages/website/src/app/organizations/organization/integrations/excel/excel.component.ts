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

  constructor(private dialog: MatDialog) {
    super();
  }

  ngOnInit() {
    this.loaderDialog = this.dialog.open(ProgressComponent, {
      disableClose: true,
      panelClass: 'custom-loading-dialog',
    });
    setTimeout(() => {
      if (this.loaderDialog) {
        this.loaderDialog.close();
      }
    }, 5000);
    // Get current user
    this.user$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((user: UserModel) => {
          this.user = user;
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Check for connections for organization user
    this.organization$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((organization: OrganizationModel) => {
          this.connectionsCount = organization.connections.size;

          if (this.user && this.user.uid in organization.users) {
            if (organization.users[this.user.uid] === 'owner') {
              this.userIsOwner = true;
            }
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    this.sheetsData$
      .pipe(
        filter((state: SheetsStateModel) => state && state.isInitialized),
        tap((state: SheetsStateModel) => {
          this.sheets = state.excel;
          this.filterSheets();
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
    this.loaderDialog.close();
  }

  filterSheets() {
    // Filter on spreadsheet name
    if (this.filterSearch === '') {
      this.sheetsFiltered = this.sheets;
    } else {
      const filterSearchClean = this.filterSearch.toLowerCase();
      this.sheetsFiltered = this.sheets.filter(
        p => !p.spreadsheetName || p.spreadsheetName.toLowerCase().indexOf(filterSearchClean) > -1
      );
    }

    // Filter on user
    switch (this.filter) {
      case 'organization':
        this.sheetsFiltered = this.sheetsFiltered;
        break;

      /*
      The owner of an Excel document isn't known
      case 'owner':
        if (this.user) {
          this.sheetsFiltered = this.sheetsFiltered.filter(s => s.spreadsheetOwner === this.user.email);
        }
        break;

      case 'ownerNot':
        if (this.user) {
          this.sheetsFiltered = this.sheetsFiltered.filter(s => s.spreadsheetOwner !== this.user.email);
        }
        break;
      */

      case 'user':
        if (this.user) {
          this.sheetsFiltered = this.sheetsFiltered.filter(s => s.users.find(u => u === this.user.uid));
        }
        break;

      case 'userNot':
        if (this.user) {
          this.sheetsFiltered = this.sheetsFiltered.filter(s => s.users.find(u => u !== this.user.uid));
        }
        break;
    }
  }

  openExcelOnline() {
    window.open('https://www.office.com/launch/excel');
  }
}
