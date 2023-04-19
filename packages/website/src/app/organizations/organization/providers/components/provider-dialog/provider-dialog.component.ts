import {Component, Inject, OnInit} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialog, MatDialogRef} from '@angular/material/dialog';
import {Select, Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {FetchProviderCredentialsFields, OpenOAuthWindow} from '@store/providers/providers.actions';
import {Observable} from 'rxjs';
import {filter, first, map, switchMap, takeUntil, tap} from 'rxjs/operators';
import {OrganizationModel, OrganizationModelConnection} from '@pma/shared/types/organization';
import {ConnectorProviderModel, ProviderType} from '@pma/shared/types/connector-provider';
import {OAUTH_TYPES} from '@pma/shared/interfaces/oauth';
import {ProviderCredentialsDialogComponent} from '@shared/components/provider-credentials-dialog/provider-credentials-dialog.component';
import {ActivatedRoute} from '@angular/router';
import {RedirectThirdParty} from '@store/auth/auth.actions';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {TranslocoService} from '@ngneat/transloco';
import {Dictionary} from '../../../../../../../../shared/interfaces/dictionary.interface';
import {ConnectorsProvidersService} from '@core/services/conntectors-providers/connectors-providers.service';

export interface ProviderDialogData {
  type: ProviderType;
  callback?: CallableFunction;
}

@Component({
  selector: 'app-provider-dialog',
  templateUrl: './provider-dialog.component.html',
  styleUrls: ['./provider-dialog.component.scss'],
})
export class ProviderDialogComponent extends BaseComponent implements OnInit {
  provider$: Observable<ConnectorProviderModel>;
  connections$: Observable<OrganizationModelConnection[]>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  isAddImmediately = false;

  constructor(
    @Inject(MAT_DIALOG_DATA) private data: ProviderDialogData,
    private dialogRef: MatDialogRef<ProviderDialogComponent>,
    private dialog: MatDialog,
    private route: ActivatedRoute,
    private transloco: TranslocoService,
    private store: Store,
    private providersService: ConnectorsProvidersService
  ) {
    super();
  }

  ngOnInit() {
    this.provider$ = this.store.select<ConnectorProviderModel>(
      state => state.connectorsProviders.entities[this.data.type]
    );

    this.connections$ = this.organization$.pipe(
      filter(Boolean),
      map((organization: OrganizationModel) => Array.from(organization.connections.values())),
      map(connections => connections.filter(c => c.type === this.data.type))
    );

    // Listen to connections changed, if no connections, add account
    this.connections$
      .pipe(
        map(connections => connections.length),
        first(),
        tap(connections => {
          if (connections === 0 && this.isAddImmediately) {
            this.addAccount();
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    this.redirectThirdParty();
  }

  async addAccount() {
    this.providersService.addAccount(this.data.type);
  }

  async sampleData() {
    this.route.queryParams
      .pipe(
        first(),
        filter(params => params.redirect_uri && params.state && params.scope),
        switchMap(params => {
          return this.store.dispatch(new RedirectThirdParty(params.redirect_uri, params.state));
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  close() {
    return this.dialogRef.close();
  }

  private redirectThirdParty() {
    this.route.queryParams
      .pipe(
        first(),
        filter(params => params.redirect_uri && params.state && params.scope),
        switchMap(params => {
          return this.connections$.pipe(
            filter(connections => connections.length > 0),
            tap(() => this.store.dispatch(new RedirectThirdParty(params.redirect_uri, params.state)))
          );
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }
}
