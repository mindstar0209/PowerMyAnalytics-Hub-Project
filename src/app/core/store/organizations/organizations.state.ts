import { Injectable } from '@angular/core';
import { OrganizationsService } from '@core/services/organizations/organizations.service';
import { Action, NgxsOnInit, Selector, State, StateContext } from '@ngxs/store';
import { Organizations } from '@store/organizations/organizations.actions';
import { map, tap } from 'rxjs/operators';
import { Dictionary } from '../../../../../shared/interfaces/dictionary.interface';
import { OrganizationModel } from '../../../../../shared/models/organization.model';
import { keyBy } from 'lodash';

export interface OrganizationsStateModel {
  isInitialized: boolean;
  entities: Dictionary<OrganizationModel>;
  selectedId: string;
}

const initialState: OrganizationsStateModel = {
  isInitialized: false,
  entities: undefined,
  selectedId: undefined,
};

@Injectable()
@State<OrganizationsStateModel>({
  name: 'organizations',
  defaults: initialState
})
export class OrganizationsState implements NgxsOnInit {

  constructor(private service: OrganizationsService) {
    //
  }

  /**
   * On initializing OrganizationsState
   * @param dispatch
   */
  ngxsOnInit({dispatch}: StateContext<OrganizationsStateModel>) {
    dispatch(Organizations.Sync);
  }

  /**
   * Get the selected organization entity
   * @param state
   */
  @Selector()
  static selected(state: OrganizationsStateModel) {
    return state.entities ? state.entities[state.selectedId] : undefined;
  }

  /**
   * Get organizations as an array
   * @param state
   */
  @Selector()
  static list(state: OrganizationsStateModel) {
    return state.entities ? Object.values(state.entities) : [];
  }

  /**
   * Listen to authentication state and updates AuthState accordingly.
   * @param dispatch
   */
  @Action(Organizations.Sync)
  sync({dispatch}: StateContext<OrganizationsStateModel>) {
    return this.service.organizations$.pipe(
      map(organizations => keyBy(organizations, OrganizationsService.primaryKey)),
      tap(entities => dispatch(new Organizations.PatchState({
        isInitialized: true,
        entities,
      })))
    )
  }

  /**
   * Select the current working organization
   * @param patchState
   * @param selectedId
   */
  @Action(Organizations.Select)
  select({patchState}: StateContext<OrganizationsStateModel>, {selectedId}: Organizations.Select) {
    return patchState({ selectedId })
  }

  /**
   * Add / Change the name of the current working organization.
   * @param getState
   * @param name
   */
  @Action(Organizations.SetName)
  setName({getState}: StateContext<OrganizationsStateModel>, {name}: Organizations.SetName) {
    return this.service.setName(getState().selectedId, name);
  }

  /**
   * Patch the current state
   * @param patchState
   * @param payload
   */
  @Action(Organizations.PatchState)
  patch({patchState}: StateContext<OrganizationsStateModel>, {payload}: Organizations.PatchState) {
    return patchState(payload);
  }
}
