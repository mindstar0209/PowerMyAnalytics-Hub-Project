import {Injectable} from '@angular/core';
import {Observable, of} from 'rxjs';
import {catchError, delay, filter, first, map, switchMap, tap, distinctUntilChanged} from 'rxjs/operators';
import {Action, NgxsOnInit, Select, State, StateContext} from '@ngxs/store';
import {DisplayError, StartLoading, StopLoading} from '@store/app/app.actions';
import {HttpErrorsService} from '@core/services/http-errors/http-errors.service';
import {ConnectorsService} from '@core/services/connectors/connectors.service';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel} from '../../../../../shared/types/organization';
import {OrganizationsService} from '@core/services/organizations/organizations.service';

import {UserModel} from '../../../../../shared/types/user';
import {SheetModel} from '../../../../../shared/types/sheets';
import {SheetsService} from '@core/services/sheets/sheets.service';
import {StreamSheetsData} from '@store/sheets/sheets.actions';


export interface SheetsStateModel {
  isInitialized: boolean;
  sheets: SheetModel[];
}

const initialState: SheetsStateModel = {
  isInitialized: false,
  sheets: []
};


@Injectable()
@State<SheetsStateModel>({
  name: 'sheets',
  defaults: initialState
})
export class SheetsState implements NgxsOnInit {

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;
  @Select(state => state.sheets) sheetsData$: Observable<SheetsStateModel>;
  
  user: UserModel;

  constructor(private organizationsService: OrganizationsService,
              private httpErrorsService: HttpErrorsService,
              private connectorsService: ConnectorsService,
              private sheetsService: SheetsService) {
  }

  ngxsOnInit({dispatch}: StateContext<SheetsStateModel>) {
    // Get current user

    this.user$.pipe(
      tap(user => {
        if (user) {
          console.log('Current user:', user);
          this.user = user;
        }
      })
    ).subscribe();

    // Get sheets data

    dispatch([StreamSheetsData]);
  }

  @Action(StreamSheetsData)
  streamSheetsData({dispatch, patchState}: StateContext<SheetsStateModel>) {
    console.log("Getting sheets data ...");

    return this.organization$.pipe(
      map((organization: OrganizationModel) => organization ? organization.id : null),
      distinctUntilChanged(),
      tap(() => patchState({isInitialized: false, sheets: []})),
      filter(Boolean),
      switchMap((organizationId: string) => this.sheetsService.getSheetsList(organizationId, this.user)),
      tap(sheets => patchState({
        isInitialized: true,
        sheets
      })),
      catchError(e => dispatch(new DisplayError(e)))
    );
  }

}
