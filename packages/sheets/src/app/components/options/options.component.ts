import {Component} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {SetOptionsAction} from '../../store/report/report.actions';

@Component({
  selector: 'app-options',
  templateUrl: './options.component.html',
  styleUrls: ['./options.component.scss'],
})
export class OptionsComponent {
  @Select(state => state.data.schema) schema$: Observable<any[]>;
  @Select(state => state.report.fields) fields$: Observable<any>;
  @Select(state => state.report.options) options$: Observable<any>;

  limit = 1000;
  desc = false;
  orderBy: string;
  showHeader = true;
  showHeaderColumns = true;
  showAllTimeValues = false;
  showNoData = true;
  showGridLines = true;
  showReadableDates = true;

  labels = {};

  constructor(private store: Store) {
    this.schema$.subscribe(schema => {
      if (schema && Array.isArray(schema)) {
        // When there is an error retrieving the schema it is not an array
        // Clean up fields (remove tables)

        schema.forEach(field => {
          this.labels[field.name] = this.cleanFieldName(field);
        });
      } else {
        this.labels = {};
      }
    });

    this.options$.subscribe(options => {
      if (options) {
        // Clean up orderBy fields (remove tables)

        this.orderBy = options.orderBy;

        if (this.orderBy) {
          this.orderBy =
            options.orderBy.indexOf('(') > 0
              ? options.orderBy.substr(0, options.orderBy.indexOf('(') - 1)
              : options.orderBy;
        }

        this.limit = options.limit;
        this.desc = options.descending;
        this.showHeader = options.showHeader;
        this.showHeaderColumns = options.showHeaderColumns;
        this.showAllTimeValues = options.showAllTimeValues;
        this.showNoData = options.showNoData;
        this.showGridLines = options.showGridLines;
        this.showReadableDates = options.showReadableDates;
      }
    });
  }

  cleanFieldName(field: any) {
    return (field.label.indexOf('(') > 0 ? field.label.split(' (').slice(0, 2).join(' (') : field.label).replace(
      ' [collection]',
      ''
    );
  }

  setOptions() {
    this.store.dispatch(
      new SetOptionsAction(
        this.limit,
        this.orderBy,
        this.desc,
        this.showHeader,
        this.showHeaderColumns,
        this.showAllTimeValues,
        this.showNoData,
        this.showGridLines,
        this.showReadableDates
      )
    );
  }

  setOptionShowHeader(isChecked: boolean) {
    this.showHeader = isChecked;
    this.setOptions();
  }

  setOptionShowHeaderColumns(isChecked: boolean) {
    this.showHeaderColumns = isChecked;
    this.setOptions();
  }

  setOptionShowallTimeValues(isChecked: boolean) {
    this.showAllTimeValues = isChecked;
    this.setOptions();
  }

  setOptionShowNoData(isChecked: boolean) {
    this.showNoData = isChecked;
    this.setOptions();
  }

  setOptionShowGridLines(isChecked: boolean) {
    this.showGridLines = isChecked;
    this.setOptions();
  }

  setOptionShowReadableDates(isChecked: boolean) {
    this.showReadableDates = isChecked;
    this.setOptions();
  }
}
