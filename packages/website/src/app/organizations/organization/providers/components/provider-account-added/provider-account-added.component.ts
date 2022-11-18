import {Component, Inject, OnInit} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {BaseComponent} from '@shared/components/base/base.component';
import {Select} from '@ngxs/store';
import {Observable} from 'rxjs';
import {filter, takeUntil, tap} from 'rxjs/operators';
import {OrganizationModel, OrganizationModelConnection} from '@pma/shared/types/organization';
import {OrganizationsState} from '@core/store/organizations/organizations.state';
import {ConnectorsStateModel} from '@core/store/connectors/connectors.state';
import {menuGroups, NavItemGroup} from '@shared/utils/navigation';

export interface AccountAddedDialogData {
  account: OrganizationModelConnection;
}

@Component({
  selector: 'app-provider-account-added',
  templateUrl: './provider-account-added.component.html',
  styleUrls: ['./provider-account-added.component.scss'],
})
export class ProviderAccountAddedComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;

  account: OrganizationModelConnection;
  organizationId: string;
  menuGroups: NavItemGroup[] = [];

  constructor(
    private dialogRef: MatDialogRef<ProviderAccountAddedComponent>,
    @Inject(MAT_DIALOG_DATA) private data: AccountAddedDialogData
  ) {
    super();

    this.account = this.data.account;
  }

  ngOnInit(): void {
    // Get organization ID for routing
    this.organization$
      .pipe(
        filter<OrganizationModel>(Boolean),
        tap((organization: OrganizationModel) => {
          this.organizationId = organization.id;
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Filter and sort navigation groups
    const sortList = ['sources', 'reports', 'exports'];

    this.menuGroups = menuGroups
      .filter(g => sortList.indexOf(g.groupTitleKey) !== -1)
      .sort((a, b) => sortList.indexOf(a.groupTitleKey) - sortList.indexOf(b.groupTitleKey));
  }

  close() {
    this.dialogRef.close();
  }
}
