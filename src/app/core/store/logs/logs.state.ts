import {Injectable} from '@angular/core';
import {State} from '@ngxs/store';
import {EntityLogModel} from '../../../../../shared/types/logs';

export interface LogsStateModel {
  isInitialized: boolean;
  collection: EntityLogModel[];
}

const initialState: LogsStateModel = {
  isInitialized: false,
  collection: []
};

@Injectable()
@State<LogsStateModel>({
  name: 'logs',
  defaults: initialState
})
export class LogsState {

  constructor() {
  }

}
