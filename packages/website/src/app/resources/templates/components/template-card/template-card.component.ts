import {Component, Input} from '@angular/core';
import {TemplateModel} from '@pma/shared/types/template';
import {ConnectorsStateModel} from '@core/store/connectors/connectors.state';
import {Observable} from 'rxjs';
import {Select} from '@ngxs/store';

@Component({
  selector: 'app-template-card',
  templateUrl: './template-card.component.html',
  styleUrls: ['./template-card.component.scss'],
})
export class TemplateCardComponent {
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;

  @Input() template: TemplateModel;
}
