import {Component} from '@angular/core';
import {BaseComponent} from '@shared/components/base/base.component';
import {Select} from '@ngxs/store';
import {Observable} from 'rxjs';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {ConnectorModel} from '../../../../../../shared/types/connector/connector.model';

@Component({
  selector: 'app-google-data-studio',
  templateUrl: './google-data-studio.component.html',
  styleUrls: ['./google-data-studio.component.scss']
})
export class GoogleDataStudioComponent extends BaseComponent {

  @Select(state => state.connectors) connectorsState$: Observable<ConnectorsStateModel>;

  openDataStudio(connector: ConnectorModel) {
    window.open(connector.integrations.dataStudio);
  }

}
