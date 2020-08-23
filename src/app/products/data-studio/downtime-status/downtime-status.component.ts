import {Component, OnDestroy, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {dayTime} from '../../../../../shared/utils/date/date';
import {BaseComponent} from '@shared/components/base/base.component';
import {StopSyncTemplateStatuses, SyncTemplateStatuses} from '@store/connectors/connectors.actions';
import {Dictionary} from '../../../../../shared/interfaces/dictionary.interface';
import {EntityLogModel} from '../../../../../shared/types/logs';
import {filter, takeUntil, tap} from 'rxjs/operators';

@Component({
  selector: 'app-downtime-status',
  templateUrl: './downtime-status.component.html',
  styleUrls: ['./downtime-status.component.scss']
})
export class DowntimeStatusComponent extends BaseComponent implements OnInit, OnDestroy {
  @Select(state => state.connectors) connectorsState$: Observable<ConnectorsStateModel>;

  days = new Array(7).fill(Date.now()).map((d, i) => new Date(d - i * dayTime).getDate()).reverse();

  logBuckets: Dictionary<EntityLogModel[]> = {};

  constructor(private store: Store) {
    super();
  }

  ngOnInit() {
    this.store.dispatch(new SyncTemplateStatuses());

    this.connectorsState$.pipe(
      filter(state => Boolean(state.historicStatuses)),
      tap(({historicStatuses, collection}) => {
        this.logBuckets = {};
        collection.forEach(c => this.logBuckets[c.type] = []);

        historicStatuses.forEach(log => {
          if (log.params.connector in this.logBuckets) {
            this.logBuckets[log.params.connector].push(log);
          }
        });

        Object.keys(this.logBuckets).forEach(k => {
          this.logBuckets[k] = this.logBuckets[k].sort((a, b) => a.createdAt > b.createdAt ? 1 : -1);
        });
      }),
      takeUntil(this.ngUnsubscribe),
    ).subscribe();
  }

  ngOnDestroy() {
    this.store.dispatch(new StopSyncTemplateStatuses());
  }

  getByTime(connector: string, day: number) {
    return this.logBuckets[connector].filter(log => log.createdAt.getDate() === day);
  }

  logColor(log: EntityLogModel) {
    if (!log.params.messages) {
      return 'orange';
    }

    const message = log.params.messages.join('');
    return message.indexOf('"executionId"') > -1 ? 'red' : 'orange';
  }

  getExecutionId(message: string) {
    const match = message.match(/"executionId":"(.*?)"/);
    if (!match) {
      return null;
    }
    return match[1];
  }

  getLogOffset(log: EntityLogModel) {
    const now = new Date();
    const denominator = now.getDate() === log.createdAt.getDate() ? now.getHours() + (now.getMinutes() / 60) : 24;
    return 100 * (log.createdAt.getHours() + log.createdAt.getMinutes() / 60) / denominator;
  }
}
