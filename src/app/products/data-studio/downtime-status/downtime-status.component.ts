import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {dayTime} from '../../../../../shared/utils/date/date';
import {BaseComponent} from '@shared/components/base/base.component';
import {StopSyncTemplateStatuses, SyncTemplateStatuses} from '@store/connectors/connectors.actions';

@Component({
  selector: 'app-downtime-status',
  templateUrl: './downtime-status.component.html',
  styleUrls: ['./downtime-status.component.scss']
})
export class DowntimeStatusComponent extends BaseComponent implements OnInit {
  @Select(state => state.connectors) connectorsState$: Observable<ConnectorsStateModel>;

  days = new Array(7).fill(Date.now()).map((d, i) => new Date(d-i*dayTime).getDate()).reverse()

  constructor(private store: Store) {
    super();
  }

  ngOnInit() {
    this.store.dispatch(new SyncTemplateStatuses());
  }

  ngOnDestroy() {
    this.store.dispatch(new StopSyncTemplateStatuses());
  }
}
