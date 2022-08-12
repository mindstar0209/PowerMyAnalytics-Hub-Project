import {Schema} from '@pma/shared/types/connector';
import * as httpErrors from 'http-errors';
import {Dictionary} from '@pma/shared/lib/interfaces/dictionary.interface';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';

export class ConnectorReporterCollection {
  column: string;

  constructor(private collectionSchema: Schema, private reportSchema: Schema) {
    this.column = this.init();
  }

  init() {
    const collectionUniqueColumns: string[] = [...new Set(this.collectionSchema.map(s => String(s.requestColumn)))];
    if (collectionUniqueColumns.length > 1) {
      throw new httpErrors.BadRequest(
        'Can only have one unique collection per request. | https://support.powermyanalytics.com/portal/en/kb/articles/community-connnector-error-invalid-combination-with-a-collection#Cause'
      );
    }
    const collectionColumn = collectionUniqueColumns[0];

    const isAdditionalMetrics = this.reportSchema.some(
      s => s.requestColumn !== collectionColumn && s.semantics && s.semantics.conceptType === 'METRIC'
    );

    if (isAdditionalMetrics) {
      throw new httpErrors.BadRequest(
        'Can only have dimensions in a request with a collection, not metrics. | https://support.powermyanalytics.com/portal/en/kb/articles/community-connnector-error-invalid-combination-with-a-collection#Cause'
      );
    }

    return collectionColumn;
  }

  extract(data: Dictionary[]): Dictionary[] {
    const column = this.column as string;
    console.info('Collection by', column);
    return flatArrayList(
      data.map(datum => {
        if (!datum[column]) {
          datum[column] = '{"": null}';
        }
        const collection = JSON.parse(datum[column]);
        return Object.keys(collection).map(key => ({
          ...datum,
          [column + '_key']: key,
          [column + '_value']: collection[key],
        }));
      })
    );
  }
}
