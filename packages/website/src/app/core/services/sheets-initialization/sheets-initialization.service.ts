import {Injectable} from '@angular/core';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {Select} from '@ngxs/store';
import {Observable} from 'rxjs';
import {distinctUntilChanged, filter, takeUntil, tap} from 'rxjs/operators';
import {ProgressComponent} from 'src/app/components/progress/progress.component';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {SheetsStateModel} from '@store/sheets/sheets.state';
import {OrganizationModel} from '@pma/shared/types/organization';
import {SheetModel} from '@pma/shared/types/sheets';
import {UserModel} from '@pma/shared/types/user';

@Injectable({
  providedIn: 'root',
})
export class SheetsInitializationService {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.sheets) sheetsData$: Observable<SheetsStateModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  constructor(private dialog: MatDialog) {}

  initializeComponent(component: any, sheetType: string) {
    component.sheetType = sheetType;
    component.loaderDialog = this.dialog.open(ProgressComponent, {
      disableClose: true,
      panelClass: 'custom-loading-dialog',
    });

    this.user$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((user: UserModel) => {
          component.user = user;
        }),
        takeUntil(component.ngUnsubscribe)
      )
      .subscribe();

    this.organization$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((organization: OrganizationModel) => {
          component.connectionsCount = organization.connections.size;

          if (component.user && component.user.uid in organization.users) {
            if (organization.users[component.user.uid] === 'owner') {
              component.userIsOwner = true;
            }
          }
        }),
        takeUntil(component.ngUnsubscribe)
      )
      .subscribe();

    this.sheetsData$
      .pipe(
        filter((state: SheetsStateModel) => state && state.isInitialized),
        tap((state: SheetsStateModel) => {
          component.sheets = state[component.sheetType];
          component.filterSheets();
        }),
        takeUntil(component.ngUnsubscribe)
      )
      .subscribe();

    component.loaderDialog.close();
  }
}
