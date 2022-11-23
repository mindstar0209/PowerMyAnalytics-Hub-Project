import {PublicOrganizationConnectionData} from '../organization';

export type ExportStatus = 'active' | 'paused' | 'error';
export type ExportReportOrGroup = 'report' | 'group';

export interface ExportExecution<Time = Date> {
  date: Time;
  executionId: string;
  message: string;
  isError: boolean;
}

export interface Export {
  destination: string;
  destinationProvider: string;
  destinationConfig: any;
  reportOrGroup: ExportReportOrGroup;
  schedule: string;
  timezone: string;
  status: ExportStatus;
  statusMessage?: string;
  logs?: ExportExecution<Date>[];
  isRunning: boolean;
}

export interface ExportDestination {
  type: string;
  provider: string;
  title: string;
  color: string;
  logoName: string;
}

export interface ExportDestinationAccount {
  organizationId: string;
  accountId: string;
  account: PublicOrganizationConnectionData;
  provider: string;
  createdAt: Date;
}
