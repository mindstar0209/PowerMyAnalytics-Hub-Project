import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { Select } from '@ngxs/store';
import { BaseComponent } from '@shared/components/base/base.component';
import { OrganizationsState } from '@store/organizations/organizations.state';
import { ProvidersStateModel } from '@store/providers/connectors-providers-state.service';
import { Observable } from 'rxjs';
import { filter, takeUntil, tap } from 'rxjs/operators';
import { Provider, ProviderType } from '../../../../../shared/interfaces/provider.interface';
import { OrganizationModel } from '../../../../../shared/models/organization.model';
import { ProviderDialogComponent } from './components/provider-dialog/provider-dialog.component';

@Component({
  selector: 'app-connectors',
  templateUrl: './connectors.component.html',
  styleUrls: ['./connectors.component.scss']
})
export class ConnectorsComponent extends BaseComponent implements OnInit {

  @Select(state => state.providers) providersState$: Observable<ProvidersStateModel[]>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  constructor(private router: Router, private route: ActivatedRoute, private dialog: MatDialog) {
    super();
  }

  ngOnInit() {
    this.onQueryParams();
  }

  private onQueryParams() {
    this.route.queryParams.pipe(
      filter(params => Boolean(params.provider)),
      tap(({provider: providerType}) => this.openProviderDialog(providerType)),
      takeUntil((this.ngUnsubscribe))
    ).subscribe();
  }

  private openProviderDialog(providerType: ProviderType) {
    return this.dialog.open(ProviderDialogComponent, {
      data: {type: providerType}
    });
  }

}
