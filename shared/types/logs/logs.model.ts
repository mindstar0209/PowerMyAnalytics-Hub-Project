import { BaseModel } from '../base';
import {EntityLog} from './logs.interface';

export interface EntityLogModel extends BaseModel, EntityLog {
}
