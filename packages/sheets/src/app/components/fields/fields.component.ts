import {Component, ElementRef, ViewChild} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable} from 'rxjs';
import {filter, tap} from 'rxjs/operators';
import {FormControl} from '@angular/forms';
import {MatOption} from '@angular/material/core';
import {CdkDragDrop, moveItemInArray} from '@angular/cdk/drag-drop';
import {SetFieldsAction} from '../../store/report/report.actions';
import {TemplateStateModel} from '../../store/template/template.state';
import {PMAService} from '../../services/pma.service.interface';

function intersection(setA, setB) {
  const intersectionSet = new Set();
  for (const elem of setB) {
    if (setA.has(elem)) {
      intersectionSet.add(elem);
    }
  }
  return intersectionSet;
}

function union(setA, setB) {
  const unionSet = new Set(setA);
  for (const elem of setB) {
    unionSet.add(elem);
  }
  return unionSet;
}

@Component({
  selector: 'app-fields',
  templateUrl: './fields.component.html',
  styleUrls: ['./fields.component.scss']
})
export class FieldsComponent {
  @Select(state => state.data.schema) schema$: Observable<any[]>;
  @Select(state => state.report.connector) connector$: Observable<string>;
  @Select(state => state.report.fields) fieldsValue$: Observable<any>;
  @Select(state => state.report.fieldNames) fieldNames$: Observable<any>;
  @Select(state => state.template) template$: Observable<any>;

  @ViewChild('input', {static: false}) input: ElementRef;

  // API schema

  schema: any;
  isError = false;
  availableSchema: any[] = []; // The available fields (which must include the table names for use in Set intersection)
  availableSchemaNoTables: any[] = []; // The available fields (without the table names)

  // Fields selection

  fieldsType = 'all';
  fieldCtrl = new FormControl();
  fieldLengthMax = 35;

  fieldsSelectedDimension: string[] = [];
  fieldsSelectedMetric: string[] = [];

  // When editing a template report, require the metrics to match the intended metrics in quantity, order, and meaning
  template: TemplateStateModel;
  templateIsOriginalFields = true;
  templateMetricsCount = 0;
  templateMetricsLabels = '';

  // Fields help link

  urlFieldsHelpTemplate = 'https://hub.powermyanalytics.com/resources/schema/CONNECTOR';
  urlFieldsHelp = '';

  constructor(private store: Store, private pmaService: PMAService) {
    this.schema$.subscribe(schema => {
      // console.log('Schema changed:', schema);

      if (schema && Array.isArray(schema)) { // When there is an error retrieving the schema it is not an array
        this.schema = {};

        schema.forEach(field => {
          // Clean up fields (remove tables)

          this.schema[field.name] = {
            ...field,
            labelNoTables: this.cleanFieldName(field.label, false),
            labelNoTablesShort: this.cleanFieldName(field.label, true)
          };

          // Check if all fields are either dimensions or metrics
          /*
          if (!this.schema[field.name].semantics || !this.schema[field.name].semantics.conceptType ||
              (this.schema[field.name].semantics.conceptType !== 'DIMENSION' && this.schema[field.name].semantics.conceptType !== 'METRIC')) {
            console.log('Field is not a dimension or metric:', field);
          }
          */
        });

        this.updateAvailableFields();
      } else {
        this.schema = null;

        if (schema && !Array.isArray(schema)) {
          this.isError = true;
        }
      }

      // Build link to connector fields help

      this.connector$.subscribe(connector => {
        let connectorHelp = connector;

        switch (connector) {
          case 'facebook_pages':
            connectorHelp = 'facebook_insights';
            break;
        }

        this.urlFieldsHelp = this.urlFieldsHelpTemplate.replace('CONNECTOR', connectorHelp);
      });
    });

    combineLatest([this.fieldsValue$, this.fieldNames$, this.template$]).pipe(
      tap(([fieldsValue, fieldsNames, template]: [string[], string[], TemplateStateModel]) => {
        // console.log('Fields changed:', fieldsValue, fieldsNames, template);
        if (fieldsValue && this.schema) {
          // Separate fields into dimensions and metrics, considering fields without semantics to be metrics
          this.fieldsSelectedDimension = Array.from(fieldsValue).filter(f => this.schema[f].semantics && this.schema[f].semantics.conceptType === 'DIMENSION') as string[];
          this.fieldsSelectedMetric = Array.from(fieldsValue).filter(f => !this.schema[f].semantics || this.schema[f].semantics.conceptType === 'METRIC') as string[];
          // console.log('Dimensions, metrics:', this.fieldsSelectedDimension, this.fieldsSelectedMetric);
        }

        this.updateAvailableFields();

        // When editing a template report, require the metrics to match the intended metrics in quantity, order, and meaning
        this.template = template;
        if (this.template && this.template.action === 'edit' && this.templateIsOriginalFields) {
          this.templateIsOriginalFields = false;

          // Template metric labels are the field names (excluding the first one, which is a date field)
          const metricsLabels = fieldsNames.filter((f, index) => index > 0).map(f => this.cleanFieldName(f, false));
          this.templateMetricsLabels = metricsLabels.join(', ');
          this.templateMetricsCount = this.fieldsSelectedMetric.length;
          // console.log('Template fields requirements:', this.templateMetricsCount, fieldsNames, this.templateMetricsLabels);
        }
      }),
    ).subscribe();
  }

  isRemovableDimension(): boolean {
    if (this.template && this.template.action === 'edit') {
      return false;
    }

    return true;
  }

  cleanFieldName(field: string, isShortened: boolean) {
    let fieldNew = (field.indexOf('(') > 0 ? field.split(' (').slice(0, -1).join(' (') : field)
      .replace(' [collection]', '');

    // Optionally truncate the field name for the mat-chip-list so that the 'delete' button is visibile

    if (isShortened) {
      fieldNew = fieldNew.substr(0, this.fieldLengthMax);
    }

    return fieldNew;
  }

  disableTooltip(element: MatOption) {
    // Disable field-name tooltip when the label does not exceed the width of the mat-select
    // This is very expensive and slows down the UI !

    return element._getHostElement().firstElementChild.scrollWidth === element._getHostElement().firstElementChild.clientWidth;
  }

  onChangeFieldsType(fieldType: string) {
    // console.log(fieldType);
  }

  selectedFieldObjects(type: string) {
    // Get selected field objects

    let fieldObjects = [];

    if (type === 'all') {
      const fieldsAll = Array.from(this.fieldsSelectedDimension);
      this.fieldsSelectedMetric.forEach(f => fieldsAll.push(f));
      fieldObjects = fieldsAll.map(f => this.schema[f]);
    } else if (type === 'dimension') {
      fieldObjects = this.fieldsSelectedDimension.map(f => this.schema[f]);
    } else if (type === 'metric') {
      fieldObjects = this.fieldsSelectedMetric.map(f => this.schema[f]);
    }

    // console.log('Get selected fields:', type, fieldObjects);
    return fieldObjects;
  }

  drop(type: string, event: CdkDragDrop<string[]>) {
    if (type === 'dimension') {
      moveItemInArray(this.fieldsSelectedDimension, event.previousIndex, event.currentIndex);
    } else if (type === 'metric') {
      moveItemInArray(this.fieldsSelectedMetric, event.previousIndex, event.currentIndex);
    }
  }

  filteredAvailableSchema() {
    // Filter fields on field type and on search string

    let search = '';

    if (this.fieldCtrl.value) {
      search = this.fieldCtrl.value.toLowerCase();
    }

    switch (this.fieldsType) {
      case 'all':
        return this.availableSchemaNoTables.filter(f => search === '' || f.labelNoTables.toLowerCase().indexOf(search) > -1);
        break;
      case 'metrics':
        return this.availableSchemaNoTables.filter(f => f.semantics.conceptType === 'METRIC' && (search === '' || f.labelNoTables.toLowerCase().indexOf(search) > -1));
        break;
      case 'dimensions':
        return this.availableSchemaNoTables.filter(f => f.semantics.conceptType === 'DIMENSION' && (search === '' || f.labelNoTables.toLowerCase().indexOf(search) > -1));
        break;
    }
  }

  updateAvailableFields() {
    const isDebug = false; // PRODUCTION: Set to false

    if (!this.schema) {
      this.availableSchema = [];
      this.availableSchemaNoTables = [];
      return;
    }

    // Get schema objects which have a 'semantics' member

    const schema = Object.keys(this.schema).map(f => this.schema[f]).filter(f => 'semantics' in f);

    if (this.fieldsSelectedDimension.length === 0 && this.fieldsSelectedMetric.length === 0) {
      this.availableSchema = schema;
      this.availableSchemaRemoveTables();
      return;
    }

    // Return other fields which share tables/joins with the fields already selected, and enforce rules for "collections"

    const fields = this.selectedFieldObjects('all');
    let tables = new Set();
    let isCollection = false;
    let isCollectionPrefix = '';

    if (isDebug) {
      console.log('Fields all:', schema);
      console.log('Fields selected:', fields);
    }

    if (fields.length > 0 && fields[0].tables) {
      // Get tables/joins for first field

      tables = new Set(fields[0].tables);
      if (fields[0].join) {
        tables = union(tables, new Set(fields[0].join));
      }

      if (isDebug) {
        console.log('Tables/joins for first field selected:', tables, fields[0]);
      }

      // Get intersection of tables/joins for all fields selected

      fields.forEach((field) => {
        if (field.tables) {
          let tablesJoins = new Set(field.tables);
          if (field.join) {
            tablesJoins = union(tablesJoins, field.join);
          }

          tables = intersection(tables, tablesJoins);
        }
      });

      // Handle collections, get prefix for first "collection" field

      for (const field of fields) {
        if (field.collection) {
          isCollection = true;
          isCollectionPrefix = field.name.replace('_key_formula', '').replace('_key', '').replace('_value', '');
          break;
        }
      }
    }

    if (isDebug) {
      console.log('Tables intersection for all fields selected', tables);
    }

    const fieldNames = new Set(fields.map(f => f.name));

    // Get available fields, considering all fields not already selected

    this.availableSchema = schema.filter(f => {
      // Handle collections:
      // When a user has selected a "collection" field, require that other METRICS share the collection prefix, and require that other DIMENSIONS
      // which are also collections share the collection prefix. Other DIMENSIONS whch are not collections are can still be included.

      if (!fieldNames.has(f.name) && isCollection) {
        let isExclude = false;

        if (f.semantics.conceptType === 'METRIC' && f.name.indexOf(isCollectionPrefix) === -1) {
          isExclude = true;
        }

        if (f.semantics.conceptType === 'DIMENSION' && f.collection && f.name.indexOf(isCollectionPrefix) === -1) {
          isExclude = true;
        }

        if (isExclude) {
          if (isDebug) {
            console.log('Field excluded, it did not match collection prefix:', isCollectionPrefix, f);
          }
          return false;
        }
      }

      if (!fieldNames.has(f.name)) {
        if (!f.tables) {
          return true;
        }

        let tablesJoins = new Set(f.tables);
        if (f.join) {
          tablesJoins = union(tablesJoins, f.join);
        }

        // Include field if it has at least ONE of the tables/joins from other selected fields

        for (const t of tablesJoins) {
          if (tables.has(t)) {
            // if (isDebug) { console.log('Field included:', f.name, f, tablesJoins); }
            return true;
          }
        }
      }

      if (isDebug) {
        console.log('Field excluded, it was already selected or it did not share tables/joins:', f, tables);
      }
      return false;
    });

    // Remove tables from field names

    this.availableSchemaRemoveTables();
  }

  availableSchemaRemoveTables() {
    // Clean up fields (remove tables)

    this.availableSchemaNoTables = this.availableSchema.map((field) => ({
      ...field,
      labelNoTables: this.cleanFieldName(field.label, false)
    }));

    // Sort fields alphabetically

    this.availableSchemaNoTables.sort((a, b) => a.labelNoTables.toLowerCase() < b.labelNoTables.toLowerCase() ? -1 : 1);
  }

  resetFormField() {
    this.fieldCtrl.setValue(null);
    this.input.nativeElement.value = '';
  }

  selectField(event) {
    // Add field to selected dimensions or metrics

    const field = this.schema[event.option.value];

    if (field.semantics && field.semantics.conceptType === 'DIMENSION') {
      this.fieldsSelectedDimension.push(event.option.value);
    } else {
      this.fieldsSelectedMetric.push(event.option.value);
    }

    this.updateAvailableFields();
    this.resetFormField();
  }

  removeField(type: string, field: any) {
    if (type === 'dimension') {
      this.fieldsSelectedDimension = this.fieldsSelectedDimension.filter(f => f !== field.name);
    } else if (type === 'metric') {
      this.fieldsSelectedMetric = this.fieldsSelectedMetric.filter(f => f !== field.name);
    }

    this.updateAvailableFields();
  }

  focusFieldCtrl() {
    // Focus on the input control so that typing is not necessary to show autoComplete
    this.input.nativeElement.focus();
  }

  setSchema() {
    // Order fields by dimensions then metrics
    const fieldsAll = Array.from(this.fieldsSelectedDimension);
    this.fieldsSelectedMetric.forEach(f => fieldsAll.push(f));

    // When editing a template report, require the metrics to match the intended metrics in quantity, order, and meaning
    let isSetFields = true;
    if (this.template && this.template.action === 'edit') {
      // console.log('Enforce template metrics requirements:', fieldsAll.length, this.templateMetricsCount);

      if (this.fieldsSelectedMetric.length !== this.templateMetricsCount) {
        isSetFields = false;

        let message;
        // console.log('Template metric labels:', this.templateMetricsLabels, this.templateMetricsLabels !== '');
        if (this.templateMetricsLabels !== '') {
          message = 'The template metrics are expected to match the following metrics in quantity and order: "' + this.templateMetricsLabels + '"';
        } else {
          message = 'The template metrics are expected to match the original metrics in quantity and order';
        }

        this.pmaService.showAlert(message, true, 'top', 0);
      }
    }

    if (isSetFields) {
      this.store.dispatch(new SetFieldsAction(fieldsAll));
    }
  }
}
