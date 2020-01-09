import {Component, Inject, OnInit} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialog, MatDialogRef} from '@angular/material/dialog';
import {Action, Select, Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {FetchProviderCredentialsFields, OpenOAuthWindow} from '@store/providers/providers.actions';
import {Observable} from 'rxjs';
import {distinctUntilChanged, filter, first, map, switchMap, switchMapTo, takeUntil, tap, withLatestFrom} from 'rxjs/operators';
import {OrganizationModel, OrganizationModelConnection} from '../../../../../../../shared/types/organization';
import {ConnectorProviderModel, ProviderType} from '../../../../../../../shared/types/connector-provider';
import {OAUTH_TYPES} from '../../../../../../../shared/interfaces/oauth';
import {ProviderCredentialsDialogComponent} from '../provider-credentials-dialog/provider-credentials-dialog.component';
import {ActivatedRoute} from '@angular/router';
import {RedirectThirdParty} from '@store/auth/auth.actions';

export interface ProviderDialogData {
  type: ProviderType;
}

@Component({
  selector: 'app-provider-dialog',
  templateUrl: './provider-dialog.component.html',
  styleUrls: ['./provider-dialog.component.scss']
})
export class ProviderDialogComponent extends BaseComponent implements OnInit {

  provider$: Observable<ConnectorProviderModel>;
  connections$: Observable<OrganizationModelConnection[]>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  constructor(@Inject(MAT_DIALOG_DATA) private data: ProviderDialogData,
              private dialogRef: MatDialogRef<ProviderDialogComponent>,
              private dialog: MatDialog,
              private route: ActivatedRoute,
              private store: Store) {
    super();
  }

  ngOnInit() {
    this.provider$ = this.store.select<ConnectorProviderModel>(state => state.connectorsProviders.entities[this.data.type]);

    this.connections$ = this.organization$.pipe(
      map(organization => Array.from(organization.connections.values())),
      map(connections => connections.filter(c => c.type === this.data.type))
    );

    // Listen to connections changed, if no connections, add account
    this.connections$.pipe(
      map(connections => connections.length),
      first(),
      tap(connections => {
        if (connections === 0) {
          return this.addAccount();
        }
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    this.redirectThirdParty();
  }

  private redirectThirdParty() {
    this.route.queryParams.pipe(
      first(),
      filter(params => params.redirect_uri && params.state),
      switchMap(params => {
        return this.connections$.pipe(
          filter(connections => connections.length > 0),
          tap(() => {
            this.store.dispatch(new RedirectThirdParty(params.redirect_uri, params.state));
          }),
        )
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  async addAccount() {
    const organizationId = this.store.snapshot().organizations.selectedId;
    const provider = this.store.snapshot().connectorsProviders.entities[this.data.type];

    switch (provider.oAuthType) {
      case OAUTH_TYPES.USER_GRANT:
        this.store.dispatch(new OpenOAuthWindow(this.data.type, organizationId));
        break;

      case OAUTH_TYPES.CLIENT_CREDENTIALS:
        this.store.dispatch(new FetchProviderCredentialsFields(this.data.type));

        this.dialog.open(ProviderCredentialsDialogComponent, {
          data: {type: this.data.type},
          panelClass: ['main-dialog']
        });
        break;

      default:
        throw new Error('Unknown oAuthType');
    }
  }

  close() {
    return this.dialogRef.close();
  }
}
