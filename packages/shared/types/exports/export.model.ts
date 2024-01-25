import {BaseModel} from '../base';
import {Export} from './export.interface';

export interface ExportModel extends BaseModel, Export {
  id: string;
  organization: string; // ID
  destinationAccount: string; // ID
  destinationAccountName?: string;
  destinationAccountEmail?: string;
  report: string; // ID of a report group or a single report
  reportName?: string;
  destinationConfigFriendly?: string;
  scheduleFriendly?: string;
  statusName?: string;
  isRunning: boolean;
}
