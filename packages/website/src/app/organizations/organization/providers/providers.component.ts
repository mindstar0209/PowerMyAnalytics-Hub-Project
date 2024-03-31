import {Component, OnInit} from '@angular/core';
import {MatDialog} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {ActivatedRoute, Router} from '@angular/router';
import {Select, Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {ProvidersStateModel} from '@store/providers/providers.state';
import {combineLatest, Observable} from 'rxjs';
import {distinctUntilChanged, filter, first, takeUntil, tap} from 'rxjs/operators';
import {ConnectorProviderModel, ProviderType} from '@pma/shared/types/connector-provider';
import {OrganizationModel} from '@pma/shared/types/organization';
import {RedirectThirdParty} from '@store/auth/auth.actions';
import {FetchProviderCredentialsFields, OpenOAuthWindow} from '@store/providers/providers.actions';
import {ProviderCredentialsDialogComponent} from '@shared/components/provider-credentials-dialog/provider-credentials-dialog.component';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {TranslocoService} from '@ngneat/transloco';
import {Dictionary} from '../../../../../../shared/interfaces/dictionary.interface';
import {OAUTH_TYPES} from '@pma/shared/interfaces/oauth';
import {ProviderAccountAddedComponent} from './components/provider-account-added/provider-account-added.component';
import {ProviderDialogComponent} from './components/provider-dialog/provider-dialog.component';
import {ConnectorsProvidersService} from '@core/services/conntectors-providers/connectors-providers.service';

@Component({
  selector: 'app-connectors',
  templateUrl: './providers.component.html',
  styleUrls: ['./providers.component.scss'],
})
export class ProvidersComponent extends BaseComponent implements OnInit {
  @Select(state => state.connectorsProviders) providersState$: Observable<ProvidersStateModel>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  accountsCounter = {};
  providersSorted: ConnectorProviderModel[] = [];
  providersFiltered: ConnectorProviderModel[] = [];
  providersFilteredOmitGoogle: ConnectorProviderModel[] = [];

  filterSearch = '';
  accountsIdsAdded: string[] = [];

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private store: Store,
    private transloco: TranslocoService,
    private providersService: ConnectorsProvidersService
  ) {
    super();
  }

  ngOnInit() {
    this.onQueryParams().catch(err => console.error('Error onQueryParams:', err));
    this.redirectThirdParty();
    this.manageAccountAdded();

    // Sort providers by accounts, then by popularity rank
    combineLatest([this.organization$, this.providersState$])
      .pipe(
        filter(all => all.every(Boolean)),
        tap(([organization, providers]) => {
          // console.log('Providers:', providers);

          // Get count of accounts per provider
          this.accountsCounter = {};

          providers.collection.forEach(connection => {
            this.accountsCounter[connection.type] = 0;
          });

          organization.connections.forEach(connection => {
            this.accountsCounter[connection.type]++;
          });

          const providersSorted = Array.from(providers.collection as ConnectorProviderModel[]).sort((a, b) => {
            if (this.accountsCounter[a.type] > this.accountsCounter[b.type]) {
              return -1;
            } else if (this.accountsCounter[a.type] < this.accountsCounter[b.type]) {
              return 1;
            } else {
              return 1;
            }
          });

          // Identify providers which have connections with exired tokens
          const connections = Array.from(organization.connections.values());
          const connectionsTokenExpired = connections.filter(
            c => c.data.isTokenValid !== undefined && !c.data.isTokenValid
          );

          this.providersSorted = [];
          providersSorted.forEach((provider: ConnectorProviderModel) => {
            const providerCopy: ConnectorProviderModel = Object.assign({}, provider) as ConnectorProviderModel;
            // Hide account errors when adding a new account
            // providerCopy.isError = connectionsTokenExpired.find(c => c.type === provider.type) ? true : false;
            this.providersSorted.push(providerCopy);
          });

          this.filterProviders();
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  filterProviders() {
    // Filter providers on search string
    if (this.filterSearch === '') {
      this.providersFiltered = this.providersSorted;
    } else {
      const filterSearchClean = this.filterSearch.toLowerCase();
      this.providersFiltered = this.providersSorted.filter(p => p.title.toLowerCase().indexOf(filterSearchClean) > -1);
    }

    // Omit Google temporarily during Oauth scopes review
    this.providersFilteredOmitGoogle = this.providersFiltered.filter(p => p.type !== 'google');

    // A connector is currently unavailable
    const provider = this.providersFiltered.find(p => p.type === 'unavailableConnectorType');
    if (provider) {
      provider.isUnavailable = true;
    }
  }

  private async onQueryParams() {
    this.route.queryParams
      .pipe(
        distinctUntilChanged(),
        filter(Boolean),
        tap(async (params: any) => {
          // Add account for given provider
          if (params.provider) {
            const provider = params.provider;

            // Do nothing if provider is unavailable
            const providerModel = this.providersFiltered.find(p => p.type === provider);
            if (providerModel && providerModel.isUnavailable) {
              console.log('Provider is unavailable:', provider);
            } else {
              if (params.redirect_uri && params.state && params.scope) {
                // Add account initiated from Looker Studio
                // E.G. providers?provider=linkedin&client_id=PMA-GDS-YW1pdA&response_type=code&redirect_uri=xxxk&state=xxx&scope=pma&approval_prompt=force
                this.openProviderDialog(provider);
              } else {
                // Add account initiated from Hub, when user clicks on provider card
                await this.providersService.addAccount(provider).catch(err => {
                  console.error('Error adding account:', err);
                });

                // Remove provider query param so that the oauth dialog will open again
                this.router.navigate([], {queryParamsHandling: 'merge', queryParams: {provider: null}}).catch(err => {
                  console.error('Error navigating after account added:', err);
                });
              }
            }
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  private redirectThirdParty() {
    this.route.queryParams
      .pipe(
        first(),
        filter(params => params.redirect_uri && params.state && !params.scope),
        tap(params => this.store.dispatch(new RedirectThirdParty(params.redirect_uri, params.state))),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  private openProviderDialog(providerType: ProviderType) {
    const dialogRef = this.dialog.open(ProviderDialogComponent, {
      data: {type: providerType},
      panelClass: ['provider-dialog', 'main-dialog'],
    });

    dialogRef
      .afterClosed()
      .pipe(
        tap(() => this.router.navigate([])),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  /* TODO Remove
  async addAccount(providerType: string) {
    const organizationId = this.store.snapshot().organizations.selectedId;
    const provider = this.store.snapshot().connectorsProviders.entities[providerType];

    const userGrantAction = (extra?: Dictionary) => {
      this.store.dispatch(new OpenOAuthWindow(providerType, organizationId, extra));
    };

    const clientCredentialsAction = (callback?: CallableFunction) => {
      this.store.dispatch(new FetchProviderCredentialsFields(providerType));

      const dialogRef = this.dialog.open(ProviderCredentialsDialogComponent, {
        data: {
          type: providerType,
          callback
        },
        panelClass: ['main-dialog']
      });
    };

    switch (provider.oAuthType) {
      case OAUTH_TYPES.USER_GRANT:
        userGrantAction();
        break;
      case OAUTH_TYPES.CLIENT_CREDENTIALS:
        clientCredentialsAction();
        break;
      case OAUTH_TYPES.TWO_STEP:
        clientCredentialsAction((form: Dictionary) => {
          userGrantAction(form);
        });
        break;
      case OAUTH_TYPES.GRANT_OR_CREDENTIALS:
        const t = 'organizations.organization.providers.dialogs.selectAuth';
        const dialogRef = this.dialog.open(ConfirmDialogComponent, {
          data: {
            title: this.transloco.translate(t + '.title'),
            actions: [
              {
                primary: false,
                value: 'USER_GRANT',
                title: this.transloco.translate(t + '.actions.userGrant', {title: providerType}),
                callback: () => {
                  dialogRef.close();
                  userGrantAction();
                }
              },
              {
                primary: false,
                value: 'CLIENT_CREDENTIALS',
                title: this.transloco.translate(t + '.actions.clientCredentials'),
                callback: () => {
                  dialogRef.close();
                  clientCredentialsAction();
                }
              }
            ]
          },
        });

        break;

      default:
        throw new Error('Unknown oAuthType');
    }

    // Remove route query params so that the oath dialog will open again
    this.router.navigate([]);
  }
  */

  manageAccountAdded() {
    // Detect when an account has been added in order to show an "Account added" dialog
    this.organization$
      .pipe(
        filter(Boolean),
        distinctUntilChanged((prev: OrganizationModel, curr: OrganizationModel) => {
          // Get accounts added
          const acccountIdsCurrent = Array.from(curr.connections.keys());
          const acccountIdsPrevious = Array.from(prev.connections.keys());
          this.accountsIdsAdded = acccountIdsCurrent.filter(e => acccountIdsPrevious.indexOf(e) === -1);

          const isUnchanged =
            prev.id !== curr.id || (prev.id === curr.id && curr.connections.size <= prev.connections.size);
          console.log('Account added:', prev.id, curr.id, curr.connections.size, prev.connections.size, isUnchanged);

          return isUnchanged;
        }),
        tap((organization: OrganizationModel) => {
          if (this.accountsIdsAdded.length > 0) {
            // Handle account added
            const accountAdded = Array.from(organization.connections.values()).find(
              c => c.id === this.accountsIdsAdded[0]
            );

            const translationPath = 'organizations.organization.providers.dialogs.provider.snackbars.accountAdded';
            const translationParams = {name: accountAdded.data.displayName};
            const translation = this.transloco.translate(translationPath, translationParams);
            this.snackBar.open(translation, null, {duration: 3000});

            // Show account-added dialog where user can choose what to do next
            const dialogRef = this.dialog.open(ProviderAccountAddedComponent, {
              data: {account: accountAdded},
              panelClass: ['account-added-dialog'],
              maxWidth: '100vw', // This must be applied directly, not via dialog class
            });
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }
}
