import {AfterViewInit, Component, OnInit, ViewChild} from '@angular/core';
import {ConnectorUsage, OrganizationModel, OrganizationModelConnection} from '@pma/shared/types/organization';
import {TranslocoService} from '@ngneat/transloco';
import {Select, Store} from '@ngxs/store';
import {Observable, of} from 'rxjs';
import {catchError, distinctUntilChanged, filter, map, switchMap, takeUntil, tap} from 'rxjs/operators';
import {OrganizationsState} from '@core/store/organizations/organizations.state';
import {ConnectorsStateModel} from '@core/store/connectors/connectors.state';
import {ProvidersStateModel} from '@core/store/providers/providers.state';
import {ConnectorModel} from '../../../../../../../../shared/types/connector/connector.model';
import {BaseComponent} from '@shared/components/base/base.component';
import {RemoveProviderAccount} from '@store/providers/providers.actions';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {Router, ActivatedRoute} from '@angular/router';

@Component({
  selector: 'app-account-detail',
  templateUrl: './account-detail.component.html',
  styleUrls: ['./account-detail.component.scss']
})
export class AccountDetailComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;
  @Select(state => state.connectorsProviders) providers$: Observable<ProvidersStateModel>;

  accountId: string;

  constructor(private dialog: MatDialog,
              private snackBar: MatSnackBar,
              private transloco: TranslocoService,
              private store: Store,
              private router: Router,
              private route: ActivatedRoute) {
    super();
  }

  ngOnInit(): void {
    this.accountId = this.route.snapshot.paramMap.get('id');
    console.log('Account details:', this.accountId);

    this.getData();
  }

  private getData() {
    this.connectors$.pipe(
      filter(state => state && state.isInitialized),
      map(state => state.collection),
      tap((connectors: ConnectorModel[]) => {
        console.log('Connectors:', connectors);
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      tap((organization: OrganizationModel) => {
        organization.connections.forEach((connection, accountId) => {

          // Get usage for the given account
          if (accountId === this.accountId)  {
            Object.entries(connection.usage).forEach(([connector, usage]) => {
              Object.entries(usage).forEach(([k, date]) => {

                /*
                  organizationId: organization.id,
                  accountId,
                  account: connection.data,
                  provider: connection.type,
                  connector: connector,
                  lastUsed: new Date(date),
                  usageKey: k,
                  usageName: connection.usageNames && connector in connection.usageNames ? connection.usageNames[connector][k] : null
                */

              });
            });
          }

        });
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

  }

}
