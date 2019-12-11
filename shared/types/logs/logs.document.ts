import {BaseDocument} from '../base';
import {EntityLog} from './logs.interface';



export interface EntityLogDocument extends BaseDocument, EntityLog {
}
