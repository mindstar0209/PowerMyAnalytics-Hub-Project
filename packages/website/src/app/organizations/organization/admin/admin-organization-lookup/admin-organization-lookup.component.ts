import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {distinctUntilChanged, filter, takeUntil, tap} from 'rxjs/operators';
import {UserModel, UserRole} from '@pma/shared/types/user';
import {
  AddOrganizationMember,
  FetchOrganizationsLookup,
  RemoveOrganizationMember,
  SelectOrganization,
} from '@core/store/organizations/organizations.actions';
import {OrganizationLookup} from '@pma/shared/types/organization';
import {Router} from '@angular/router';
import {OrganizationsState, OrganizationsStateModel} from '@core/store/organizations/organizations.state';
import {BaseComponent} from '@shared/components/base/base.component';

@Component({
  selector: 'app-admin-organization-lookup',
  templateUrl: './admin-organization-lookup.component.html',
  styleUrls: ['./admin-organization-lookup.component.scss'],
})
export class AdminOrganizationLookupComponent extends BaseComponent implements OnInit {
  @Select(state => state.auth.user) user$: Observable<UserModel>;
  @Select(state => state.organizations.entityLookup) entityLookup$: Observable<OrganizationLookup[]>;
  @Select(OrganizationsState) organizationsState$: Observable<OrganizationsStateModel>;

  user: UserModel;
  userOrganizations: string[] = [];

  lookupIsCached = true;
  lookupGroupSelected = 'standard';
  lookupGroups: any[] = [
    {value: 'standard', name: 'Trial, Live, Paused, Unpaid, and Dunning'},
    {value: 'extended', name: 'Cancelled and Expired Trials'},
  ];

  isEntitiesLoading = false;
  isEntitiesLoaded = false;
  entities: OrganizationLookup[];

  search = '';
  searchResults: OrganizationLookup[] = [];
  searchResultsCount = 0;

  constructor(private store: Store, private router: Router) {
    super();
  }

  ngOnInit(): void {
    // Get list of organizations for lookup
    this.entityLookup$
      .pipe(
        filter(Boolean),
        tap((entities: OrganizationLookup[]) => {
          this.entities = entities;
          this.isEntitiesLoading = false;
          this.isEntitiesLoaded = true;
          // console.log('Organizations for lookup:', this.entities.length, this.entities.slice(0,20));
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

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

    this.organizationsState$
      .pipe(
        filter(state => state && state.isInitialized),
        tap(state => {
          this.userOrganizations = Object.keys(state.entities);
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  fetchOrganizationsLookup() {
    // Fetch organizations for lookup
    this.isEntitiesLoading = true;
    this.isEntitiesLoaded = false;
    this.store.dispatch(new FetchOrganizationsLookup(this.lookupGroupSelected, this.lookupIsCached));

    // Clear search
    this.search = '';
    this.searchResults = [];
    this.searchResultsCount = 0;
  }

  lookup() {
    // Lookup organizations by ID/name, subscriptionID, or user emails
    this.searchResults = [];
    this.searchResultsCount = 0;

    if (this.entities && this.search !== '') {
      const searchCleaned = this.search.toLowerCase();
      const searchTarget = e =>
        [e.id, e.name ? e.name.toLowerCase() : 'unnamed', e.subscriptionId].concat(e.emails).join('|').toLowerCase();
      this.searchResults = this.entities.filter(e => searchTarget(e).includes(searchCleaned));

      // Show top results
      this.searchResultsCount = this.searchResults.length;
      this.searchResults = this.searchResults.slice(0, 10);
    }
  }

  useOrganization(organizationId: string) {
    this.store.dispatch(new SelectOrganization(organizationId));
    this.router.navigate(['organizations', organizationId]);
  }

  canAddSelfToOrganization(organizationId: string) {
    if (this.userOrganizations.indexOf(organizationId) === -1) {
      return true;
    }
    return false;
  }

  canRemoveSelfFromOrganization(organizationId: string) {
    if (this.userOrganizations.indexOf(organizationId) !== -1) {
      return true;
    }
    return false;
  }

  addSelfToOrganization(organizationId: string) {
    this.store.dispatch(new AddOrganizationMember(this.user.uid, organizationId, UserRole.Editor));
    setTimeout(() => {
      this.store.dispatch(new SelectOrganization(organizationId));
      this.router.navigate(['organizations', organizationId]);
    }, 500);
  }

  removeSelfFromOrganization(organizationId: string) {
    this.store.dispatch(new RemoveOrganizationMember(this.user.uid, organizationId));
  }
}
