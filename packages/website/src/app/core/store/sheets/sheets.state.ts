import {Injectable} from '@angular/core';
import {Observable, of} from 'rxjs';
import {catchError, distinctUntilChanged, filter, map, switchMap, tap} from 'rxjs/operators';
import {Action, NgxsOnInit, Select, State, StateContext} from '@ngxs/store';
import {DisplayError, StartLoading, StopLoading} from '@store/app/app.actions';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel} from '@pma/shared/types/organization';
import {PublicUserData} from '@pma/shared/types/user';
import {SheetModel} from '@pma/shared/types/sheets';
import {SheetsService} from '@core/services/sheets/sheets.service';
import {DeleteScheduledRefresh, StreamSheetsData} from '@store/sheets/sheets.actions';

export interface SheetsStateModel {
  isInitialized: boolean;
  sheets: SheetModel[];
  excel: SheetModel[];
}

const initialState: SheetsStateModel = {
  isInitialized: false,
  sheets: [],
  excel: [],
};

@Injectable()
@State<SheetsStateModel>({
  name: 'sheets',
  defaults: initialState,
})
export class SheetsState implements NgxsOnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  usersData: PublicUserData[];

  constructor(private sheetsService: SheetsService) {}

  ngxsOnInit({dispatch}: StateContext<SheetsStateModel>) {
    // Get organization usersData

    this.organization$
      .pipe(
        filter(Boolean),
        tap((organization: OrganizationModel) => {
          if (organization.usersData) {
            this.usersData = organization.usersData;
          }
        })
      )
      .subscribe();

    // Get sheets data

    dispatch([StreamSheetsData]);
  }

  @Action(StreamSheetsData)
  streamSheetsData({dispatch, patchState}: StateContext<SheetsStateModel>) {
    return this.organization$.pipe(
      map((organization: OrganizationModel) => (organization ? organization.id : null)),
      distinctUntilChanged(),
      tap(() => patchState({isInitialized: false, sheets: []})),
      filter(Boolean),
      switchMap((organizationId: string) => this.sheetsService.getSheetsList(organizationId, this.usersData)),
      tap(sheets =>
        patchState({
          isInitialized: true,
          sheets: sheets.filter(s => s.platform === 'sheets'),
          excel: sheets.filter(s => s.platform === 'excel'),
        })
      ),
      catchError(e => dispatch(new DisplayError(e)))
    );
  }

  @Action(DeleteScheduledRefresh)
  async deleteScheduledRefresh({dispatch}: StateContext<SheetsStateModel>, {organizationId, spreadsheetId}) {
    dispatch(StartLoading);

    let deleteSchedule;
    try {
      deleteSchedule = await this.sheetsService.deleteScheduledRefresh(organizationId, spreadsheetId);
    } catch (e) {
      dispatch(new DisplayError(e));
    }

    dispatch(StopLoading);

    return of(deleteSchedule);
  }
}
