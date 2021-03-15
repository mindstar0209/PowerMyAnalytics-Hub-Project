import {Component, OnInit} from '@angular/core';
import {MatDialog} from '@angular/material/dialog';
import {ActivatedRoute, Router} from '@angular/router';
import {Select, Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {ProvidersStateModel} from '@store/providers/providers.state';
import {Observable, combineLatest} from 'rxjs';
import {distinctUntilChanged, filter, first, map, takeUntil, tap} from 'rxjs/operators';
import {ConnectorProviderModel, ProviderType} from '@pma/shared/types/connector-provider';
import {OrganizationModel} from '@pma/shared/types/organization';
import {ProviderDialogComponent} from './components/provider-dialog/provider-dialog.component';
import {RedirectThirdParty} from '@store/auth/auth.actions';

@Component({
  selector: 'app-connectors',
  templateUrl: './providers.component.html',
  styleUrls: ['./providers.component.scss']
})
export class ProvidersComponent extends BaseComponent implements OnInit {

  @Select(state => state.connectorsProviders) providersState$: Observable<ProvidersStateModel>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  accountsCounter = {};
  providersSorted: ConnectorProviderModel[] = [];

  constructor(private router: Router, private route: ActivatedRoute, private dialog: MatDialog, private store: Store) {
    super();
  }

  ngOnInit() {
    this.onQueryParams();
    this.redirectThirdParty();

    // Sort providers by accounts, then by popularity rank
    combineLatest([this.organization$, this.providersState$]).pipe(
      filter(all => all.every(Boolean)),
      tap(([organization, providers]) => {
        // Get count of accounts per provider
        this.accountsCounter = {};

        providers.collection.forEach(connection => {
          this.accountsCounter[connection.type] = 0;
        });

        organization.connections.forEach(connection => {
          this.accountsCounter[connection.type]++;
        });

        this.providersSorted = Array.from(providers.collection as ConnectorProviderModel[]).sort((a, b) => {
          if (this.accountsCounter[a.type] > this.accountsCounter[b.type]) {
            return -1;
          } else if (this.accountsCounter[a.type] < this.accountsCounter[b.type]) {
            return 1;
          } else {
            return 1;
          }
        });
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  /**
   * TODO docs
   */
  private onQueryParams() {
    this.route.queryParams.pipe(
      map(params => params.provider),
      distinctUntilChanged(),
      filter(Boolean),
      tap((provider: ProviderType) => this.openProviderDialog(provider)),
      takeUntil((this.ngUnsubscribe))
    ).subscribe();
  }

  private redirectThirdParty() {
    this.route.queryParams.pipe(
      first(),
      filter(params => params.redirect_uri && params.state && !params.scope),
      tap((params) => this.store.dispatch(new RedirectThirdParty(params.redirect_uri, params.state))),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  /**
   * TODO docs
   * @param providerType ProviderType
   */
  private openProviderDialog(providerType: ProviderType) {
    const dialogRef = this.dialog.open(ProviderDialogComponent, {
      data: {type: providerType},
      panelClass: ['provider-dialog', 'main-dialog']
    });

    dialogRef.afterClosed().pipe(
      tap(() => this.router.navigate([])),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

}
