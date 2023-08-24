import {BaseModel} from '../base';
import {Report, ReportGroup} from './report.interface';

export interface ReportDefinitionModel extends BaseModel, Report {
  id: string;
  organizationId: string;
  groupName: string;
  ownerEmail: string;
  ownerDisplayName: string;
  ownerPhotoURL: string;
  templateName: string;
}

export interface ReportGroupModel extends BaseModel, ReportGroup {
  id: string;
}

export interface ReportPreview extends ReportDefinitionModel {
  connectorPreview: string;
  accountPreview: string;
  accountConfigPreview: any;
  filtersPreview: any;
  fieldsPreviewMetric: string[];
  fieldsPreviewDimension: string[];
  fieldOrderBy: string;
}
