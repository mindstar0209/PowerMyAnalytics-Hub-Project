import {Component} from '@angular/core';
import {BaseComponent} from '@shared/components/base/base.component';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {ConnectorModel} from '../../../../../../shared/types/connector/connector.model';
import {OpenConnectorInDataStudio} from '@store/providers/providers.actions';

@Component({
  selector: 'app-google-data-studio',
  templateUrl: './google-data-studio.component.html',
  styleUrls: ['./google-data-studio.component.scss']
})
export class GoogleDataStudioComponent extends BaseComponent {

  @Select(state => state.connectors) connectorsState$: Observable<ConnectorsStateModel>;

  constructor(private store: Store) {
    super();
  }

  openDataStudio(connector: ConnectorModel) {
    this.store.dispatch(new OpenConnectorInDataStudio(connector));
  }

}
