import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { Select } from '@ngxs/store';
import { BaseComponent } from '@shared/components/base/base.component';
import { OrganizationsState } from '@store/organizations/organizations.state';
import { ProvidersStateModel } from '@store/providers/providers.state';
import { Observable } from 'rxjs';
import { filter, takeUntil, tap } from 'rxjs/operators';
import { ProviderType } from '../../../../../shared/types/connector-provider';
import { OrganizationModel } from '../../../../../shared/types/organization';
import { ProviderDialogComponent } from './components/provider-dialog/provider-dialog.component';

@Component({
  selector: 'app-connectors',
  templateUrl: './providers.component.html',
  styleUrls: ['./providers.component.scss']
})
export class ProvidersComponent extends BaseComponent implements OnInit {

  @Select(state => state.connectorsProviders) providersState$: Observable<ProvidersStateModel>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  accountsCounter = {};

  constructor(private router: Router, private route: ActivatedRoute, private dialog: MatDialog) {
    super();
  }

  ngOnInit() {
    this.onQueryParams();

    // Initialize counter
    this.organization$.pipe(
      tap(organization => {
        this.accountsCounter = {};
        console.log(organization.connections);

        organization.connections.forEach(connection => {
          console.log(connection);
          if (!(connection.type in this.accountsCounter)) {
            this.accountsCounter[connection.type] = 0;
          }
          this.accountsCounter[connection.type]++;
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
      filter(params => Boolean(params.provider)),
      tap(({provider: providerType}) => this.openProviderDialog(providerType)),
      takeUntil((this.ngUnsubscribe))
    ).subscribe();
  }

  /**
   * TODO docs
   * @param providerType ProviderType
   */
  private openProviderDialog(providerType: ProviderType) {
    const dialogRef = this.dialog.open(ProviderDialogComponent, {
      data: {type: providerType},
      panelClass: 'provider-dialog'
    });

    dialogRef.afterClosed().pipe(
      tap(() => this.router.navigate([])),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

}
