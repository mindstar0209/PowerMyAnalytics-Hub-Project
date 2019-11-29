import {Injectable} from '@angular/core';
import {OrganizationsService} from '@core/services/organizations/organizations.service';
import {Action, NgxsOnInit, Selector, State, StateContext} from '@ngxs/store';
import {ChangeOrganizationMemberRole, InviteOrganizationMember, PatchStreamedOrganizations, RemoveOrganizationMember, SelectOrganization, SetOrganizationName, StreamOrganizations} from '@store/organizations/organizations.actions';
import {cloneDeep, keyBy} from 'lodash';
import {of} from 'rxjs';
import {map, tap} from 'rxjs/operators';
import {Dictionary} from '../../../../../shared/interfaces/dictionary.interface';
import {OrganizationModel} from '../../../../../shared/types/organization';
import {RemoveProviderAccount} from '@store/providers/providers.actions';
import {AccountsService} from '@core/services/accounts/accounts.service';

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
   * Get the selected organization entity
   */
  @Selector()
  static selected(state: OrganizationsStateModel) {
    return state.entities ? state.entities[state.selectedId] : undefined;
  }

  /**
   * Get organizations as an array
   */
  @Selector()
  static list(state: OrganizationsStateModel) {
    return state.entities ? Object.values(state.entities) : [];
  }

  /**
   * On initializing OrganizationsState
   * @param dispatch - dispatch action
   */
  ngxsOnInit({dispatch}: StateContext<OrganizationsStateModel>) {
    dispatch(StreamOrganizations);
  }

  /**
   * Listen to authentication state and updates AuthState accordingly.
   */
  @Action(StreamOrganizations)
  stream({dispatch}: StateContext<OrganizationsStateModel>) {
    return this.service.organizations$.pipe(
      map(organizations => keyBy(organizations, OrganizationsService.primaryKey)),
      tap(entities => dispatch(new PatchStreamedOrganizations({
        isInitialized: true,
        entities,
      })))
    );
  }

  /**
   * Select the current working organization
   * @param patchState - patch state
   * @param selectedId - selected organization id
   */
  @Action(SelectOrganization)
  select({patchState}: StateContext<OrganizationsStateModel>, {selectedId}: SelectOrganization) {
    return patchState({selectedId});
  }

  /**
   * Add / Change the name of the current working organization.
   * @param getState - get current state
   * @param name - the desired organization name
   */
  @Action(SetOrganizationName)
  setName({getState}: StateContext<OrganizationsStateModel>, {name}: SetOrganizationName) {
    return this.service.setName(getState().selectedId, name);
  }

  /**
   * TODO docs
   * @param getState OrganizationsStateModel
   * @param email string
   * @param role UserRole
   */
  @Action(InviteOrganizationMember)
  inviteMember({getState}: StateContext<OrganizationsStateModel>, {email, role}: InviteOrganizationMember) {
    return this.service.inviteMember(getState().selectedId, email, role);
  }

  /**
   * TODO docs
   * @param getState OrganizationsStateModel
   * @param uid string
   */
  @Action(RemoveOrganizationMember)
  removeMember({getState}: StateContext<OrganizationsStateModel>, {uid}: RemoveOrganizationMember) {
    return of(this.service.removeMember(getState().selectedId, uid));
  }

  /**
   * TODO docs
   * @param getState OrganizationsStateModel
   * @param uid string
   * @param role UserRole
   */
  @Action(ChangeOrganizationMemberRole)
  changeMemberRole({getState}: StateContext<OrganizationsStateModel>, {uid, role}: ChangeOrganizationMemberRole) {
    return this.service.changeRole(getState().selectedId, uid, role);
  }

  /**
   * Patch the current state
   * @param patchState of the current state
   * @param payload of the streamed state
   */
  @Action(PatchStreamedOrganizations)
  patch({patchState}: StateContext<OrganizationsStateModel>, {payload}: PatchStreamedOrganizations) {
    return patchState(payload);
  }

  /**
   * Remove account from provider
   */
  @Action(RemoveProviderAccount)
  async removeConnection({getState}: StateContext<OrganizationsStateModel>, {accountId}: RemoveProviderAccount) {
    const organization = OrganizationsState.selected(getState());

    return of(this.service.removeConnection(organization.id, accountId))
  }
}
