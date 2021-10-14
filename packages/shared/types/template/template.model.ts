import {BaseModel} from '../base';
import {Template} from './template.interface';

export interface TemplateImage {
  templateId: string;
  ref: any;
  url: string;
  title: string;
  number: number;
}

export interface TemplateModel extends BaseModel, Template {
  id: string;
  images?: TemplateImage[];
  url?: string;
}
