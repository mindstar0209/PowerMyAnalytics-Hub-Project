import {Action, State, StateContext} from '@ngxs/store';
import {Injectable} from '@angular/core';

export type ReportTab = 'connectors' | 'account' | 'dateRange' | 'config' | 'fields' | 'filters' | 'options';

export interface ReportModel {
  activeTab: ReportTab;
  connector: any;
  connectorApiType: string,
  organizationId: string;
  accountId: string;
  dateRange: { start: Date, end: Date, isIncludeToday: boolean, predefinedRangeName: string };
  config: any;
  fields: any[];
  fieldNames: string[];
  filters: any;
  options: { limit: number, orderBy: string, descending: boolean, showHeader: boolean, showHeaderColumns: boolean, showAllTimeValues: boolean };
  reportAddedOrUpdated: boolean;
  reportAddedOrUpdatedMessage: string;
  reportEditedMessage: string;
}

export interface ReportsStateModel {
  collection: Array<ReportModel>;
}

@Injectable()
@State<ReportsStateModel>({
  name: 'reports',
  defaults: {
    collection: []
  }
})
export class ReportsState {
}
