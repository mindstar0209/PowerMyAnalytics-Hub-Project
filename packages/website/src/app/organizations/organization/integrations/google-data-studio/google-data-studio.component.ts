import {Component, OnInit} from '@angular/core';
import {BaseComponent} from '@shared/components/base/base.component';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {filter, takeUntil, tap} from 'rxjs/operators';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {ConnectorModel} from '@pma/shared/types/connector/connector.model';
import {OpenConnectorInDataStudio} from '@store/providers/providers.actions';

@Component({
  selector: 'app-google-data-studio',
  templateUrl: './google-data-studio.component.html',
  styleUrls: ['./google-data-studio.component.scss']
})
export class GoogleDataStudioComponent extends BaseComponent implements OnInit {
  @Select(state => state.connectors) connectorsState$: Observable<ConnectorsStateModel>;

  connectors: ConnectorModel[] = [];
  connectorsFiltered: ConnectorModel[] = [];
  filterSearch = '';

  constructor(private store: Store) {
    super();
  }

  ngOnInit() {
    // Get connectors for filtering
    this.connectorsState$.pipe(
      filter((state: ConnectorsStateModel) => state && state.isInitialized),
      tap((state: ConnectorsStateModel) => {
        this.connectors = [];
        state.collection.map(connector => this.connectors.push(Object.assign({}, connector)));
        this.filterConnectors();
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  filterConnectors() {
    // Filter connectors on search string
    if (this.filterSearch === '') {
      this.connectorsFiltered = this.connectors;
    } else {
      const filterSearchClean = this.filterSearch.toLowerCase();
      this.connectorsFiltered = this.connectors.filter(c => c.title.toLowerCase().indexOf(filterSearchClean) > -1);
    }

    // A connector is currently unavailable
    const connector = this.connectorsFiltered.find(p => p.type === 'unavailableConnectorType');
    if (connector) {
      connector.isUnavailable = true;
    }
  }

  openDataStudio(connector: ConnectorModel) {
    // Do nothing if connector is unavailable
    if (connector.isUnavailable) {
      console.log('Connector is unavailable:', connector.type);
    } else {
      this.store.dispatch(new OpenConnectorInDataStudio(connector));
    }
  }

}
