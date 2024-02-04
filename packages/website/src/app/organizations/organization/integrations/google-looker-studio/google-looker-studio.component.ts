import {Component, OnInit} from '@angular/core';
import {BaseComponent} from '@shared/components/base/base.component';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {filter, takeUntil, tap, distinctUntilChanged} from 'rxjs/operators';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {ConnectorModel} from '@pma/shared/types/connector/connector.model';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel} from '@pma/shared/types/organization';
import {OpenConnectorInLookerStudio} from '@store/providers/providers.actions';
import {ProgressComponent} from 'src/app/components/progress/progress.component';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';

@Component({
  selector: 'app-google-looker-studio',
  templateUrl: './google-looker-studio.component.html',
  styleUrls: ['./google-looker-studio.component.scss'],
})
export class GoogleLookerStudioComponent extends BaseComponent implements OnInit {
  @Select(state => state.connectors) connectorsState$: Observable<ConnectorsStateModel>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  loaderDialog: MatDialogRef<ProgressComponent>;
  connectors: ConnectorModel[] = [];
  connectorsFiltered: ConnectorModel[] = [];
  organizationConnectionProviders: string[] = [];
  filterSearch = '';
  filterForConnections = true;

  constructor(private store: Store, private dialog: MatDialog) {
    super();
  }

  ngOnInit() {
    this.loaderDialog = this.dialog.open(ProgressComponent, {
      disableClose: true,
      panelClass: 'custom-loading-dialog',
    });
    // Get connectors for filtering
    this.connectorsState$
      .pipe(
        filter((state: ConnectorsStateModel) => state && state.isInitialized),
        tap((state: ConnectorsStateModel) => {
          this.connectors = [];
          state.collection.map(connector => this.connectors.push(Object.assign({}, connector)));
          this.filterConnectors();
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Get organization connections for filtering
    this.organization$
      .pipe(
        filter(Boolean),
        distinctUntilChanged((a: OrganizationModel, b: OrganizationModel) => a.id === b.id),
        tap((organization: OrganizationModel) => {
          this.organizationConnectionProviders = Array.from(organization.connections.values()).map(c => c.type);
          console.log('Organization connection providers:', this.organizationConnectionProviders);
          this.filterConnectors();
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
    this.loaderDialog.close();
  }

  filterConnectors() {
    // Filter connectors on search string
    if (this.filterSearch === '') {
      this.connectorsFiltered = this.connectors;
    } else {
      const filterSearchClean = this.filterSearch.toLowerCase();
      this.connectorsFiltered = this.connectors.filter(c => c.title.toLowerCase().indexOf(filterSearchClean) > -1);
    }

    // Filter connectors for user connections
    if (this.filterForConnections && this.organizationConnectionProviders.length > 0) {
      this.connectorsFiltered = this.connectorsFiltered.filter(c =>
        this.organizationConnectionProviders.includes(c.provider)
      );
    }

    // A connector is currently unavailable
    const connector = this.connectorsFiltered.find(p => p.type === 'unavailableConnectorType');
    if (connector) {
      connector.isUnavailable = true;
    }
  }

  openLookerStudio(connector: ConnectorModel) {
    // Do nothing if connector is unavailable
    if (connector.isUnavailable) {
      console.log('Connector is unavailable:', connector.type);
    } else {
      this.store.dispatch(new OpenConnectorInLookerStudio(connector));
    }
  }
}
