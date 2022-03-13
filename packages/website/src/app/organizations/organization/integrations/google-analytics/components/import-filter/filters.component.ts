import {Component, ElementRef, OnInit, ViewChild} from '@angular/core';
import {FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators} from '@angular/forms';
import {Select, Store} from '@ngxs/store';
import {MatAutocompleteSelectedEvent} from '@angular/material/autocomplete';
import {Observable} from 'rxjs';
import {filter, first, map, takeUntil, tap} from 'rxjs/operators';
import {GoogleAnalyticsStateModel} from '@store/google-analytics/google-analytics.state';
import {BaseComponent} from '@shared/components/base/base.component';
import {SetImportFilter} from '@core/store/google-analytics/google-analytics.actions';
import {TranslocoService} from '@ngneat/transloco';

export interface FilterField {
  type: string; // Same as values of schema.semanticType: ['NUMBER', 'TEXT', 'CURRENCY', 'PERCENT', 'YEAR_MONTH_DAY']
  name: string;
  label: string;
  description: string;
}

export interface FilterCondition {
  name: string;
  field: FilterField;
  operator: string; // ['equal', 'startsWith', 'contains', 'isWhiteSpace', 'regexMatch, 'regexMatchSensitive', 'in'] for TEXT type and ['=', '>', '>=', '<', '<='] for OTHER types
  value: any;
}

export interface ReportFilter {
  behaviorIncludeExclude: string;
  behaviorAndOr: string;
  conditions: FilterCondition[];
}

@Component({
  selector: 'app-filters',
  templateUrl: './filters.component.html',
  styleUrls: ['./filters.component.scss']
})
export class FiltersComponent extends BaseComponent implements OnInit {
  @ViewChild('input', {static: false}) input: ElementRef;

  @Select(state => state.googleAnalytics) googleAnalytics$: Observable<GoogleAnalyticsStateModel>;

  // Schema

  allowFieldsFormula = true;

  // Form

  form: FormGroup;

  // Filter definition

  filtersObject: any = {};
  behaviorIncludeExclude = 'none'; // ['none', 'include', 'exclude']
  behaviorAndOr = 'and'; // ['and', 'or']
  conditions: FilterCondition[] = [];
  conditionEditing: FilterCondition;
  isEditing = false;
  isEditingIndex = -1;

  // Filter options

  filtersInclude: any[] = [
    {name: 'No Filter', value: 'none'},
    {name: 'Include data', value: 'include'},
    {name: 'Exclude data', value: 'exclude'}
  ];

  filtersAndOr: any[] = [
    {name: 'And', value: 'and'},
    {name: 'Or', value: 'or'}
  ];

  filtersField: FilterField[] = []; // All available fields
  filtersFieldSelected: FilterField[] = []; // Selected fields (only 1 will be allowed)

  filtersOperator: any[];
  filtersOperatorText: any[] = [
    {name: 'Equal to', value: 'equal'},
    {name: 'Starts with', value: 'startsWith'},
    {name: 'Contains', value: 'contains'},
    {name: 'Is whitespace (blank)', value: 'isWhiteSpace'},
    {name: 'Regex (case-insensitive)', value: 'regexMatch'},
    {name: 'Regex (case-sensitive)', value: 'regexMatchSensitive'},
    {name: 'In comma-separated list', value: 'in'}
  ];

  filtersOperatorNumber: any[] = [
    {name: 'Equal to (=)', value: '='},
    {name: 'Greater than (>)', value: '>'},
    {name: 'Greater than or equal to (>=)', value: '>='},
    {name: 'Less than (<)', value: '<'},
    {name: 'Less than or equal to (<=)', value: '<='}
  ];

  translationPathRoot = 'organizations.organization.integrations.ga.dialogs.import.form.filter.';

  // GA fields to filter on, excluding 'date'
  fieldsGoogleAnalytics = {
    source: 'Source',
    medium: 'Medium',
    campaign: 'Campaign',
    adContent: 'Ad Content',
    keyword: 'Keyword',
    adMatchedQuery: 'Ad Matched Query',
    adDestinationUrl: 'Ad Destination Ur',
    adCost: 'Ad Cost',
    adClicks: 'Ad Clicks',
    impressions: 'Ad Impressions'
  };


  constructor(private store: Store, private transloco: TranslocoService) {
    super();
  }

  ngOnInit() {
    // Filter condition editing form

    this.form = new FormGroup({
        filterName: new FormControl(null, {validators: [Validators.required]}),
        fieldInput: new FormControl(null),
        filterComparisonOperator: new FormControl(null, {validators: [Validators.required]}),
        filterComparisonValue: new FormControl(null, {validators: [Validators.required]}),
        filterComparisonValueDate: new FormControl(null, {validators: [Validators.required]})
      },
      {validators: this.filterValidator.bind(this)}
    );

    // Build set of fields to filter on
    this.filtersField = [];

    // Allow filtering on GA fields
    Object.keys(this.fieldsGoogleAnalytics).forEach((field: string) => {
      let type = 'TEXT';

      if (['adCost', 'adClicks', 'impressions'].indexOf(field) > -1) {
        type = 'NUMBER';
      }

      this.filtersField.push({
        type,
        label: this.fieldsGoogleAnalytics[field],
        name: 'ga:' + field,
        description: field
      });
    });

    // Allow filtering on all schema fields
    // console.log('Filter schema:', this.schema);
    /*
    this.schema.forEach(field => {
      if (field.semantics) {
        let type = '';

        if (field.formula && this.allowFieldsFormula) {
          // Formula field, may not have the semanticType property

          if (field.semantics.semanticType) {
            type = field.semantics.semanticType;
          }
          else {
            type = field.semantics.semanticGroup;

            if (type === 'NUMERIC') {
              type = 'NUMBER';
            }
          }
        }
        else {
          // Regular field, SHOULD have semanticType property

          type = 'NUMBER';

          if (field.semantics.semanticType) {
            type = field.semantics.semanticType;
          }

          if (type.match(/^CURRENCY/)) { // CURRENCY_USD
            type = 'CURRENCY';
          }
        }

        // Add field for filtering

        this.filtersField.push({
          type,
          label: this.cleanFieldName(field, false),
          name: field.name,
          description: field.description
        });
      }
      else {
        // Some fields don't have semantic info, so skip these (generaly PMA-specific fields)
        // console.log('Field has no semantics:', field);
      }
    });
    */

    // Get filters from analytics state

    this.googleAnalytics$.pipe(
      filter(state => state.isImportInitialized),
      first(),
      map((state: GoogleAnalyticsStateModel) => state.import.settingsForm.model.connector.filter),
      tap(filtersObjectJson => {
        // console.log('Filters from state (JSON):', filtersObjectJson);

        if (filtersObjectJson) {
          const filtersObject = JSON.parse(filtersObjectJson);

          if (filtersObject && filtersObject.conditions) {
            this.conditions = [];
            this.behaviorIncludeExclude = filtersObject.behaviorIncludeExclude;
            this.behaviorAndOr = filtersObject.behaviorAndOr;
            filtersObject.conditions.forEach(f => this.conditions.push(Object.assign({}, f))); // Copy the read-only state object
          } else {
            this.conditions = [];
            this.behaviorIncludeExclude = 'none';
            this.behaviorAndOr = 'and';
          }
        }
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  filterValidator: ValidatorFn = (control: FormGroup): ValidationErrors | null => {
    if (this.conditionEditing) {
      // Validate field selected

      if (this.filtersFieldSelected.length !== 1) {
        const message = this.transloco.translate(this.translationPathRoot + 'conditionErrorField');
        return {errorFieldMissing: message};
      }

      switch (this.conditionEditing.field.type) {
        case 'TEXT':
          break;

        case 'NUMBER':
        case 'CURRENCY':
        case 'PERCENT':
          const filterComparisonValue = control.get('filterComparisonValue');

          if (!filterComparisonValue.value || isNaN(Number(filterComparisonValue.value))) {
            const message = this.transloco.translate(this.translationPathRoot + 'conditionErrorNumber');
            return {errorFieldNotNumeric: message};
          }
          break;

        case 'YEAR_MONTH_DAY':
          const filterComparisonValueDate = control.get('filterComparisonValueDate');
          // console.log('Validate date:', typeof(filterComparisonValueDate.value), filterComparisonValueDate.value);

          if (!(filterComparisonValueDate.value instanceof Date)) {
            const message = this.transloco.translate(this.translationPathRoot + 'conditionErrorDate');
            return {errorFieldNotDate: message};
          }
          break;
      }
    }

    return null;
  }

  cleanFieldName(field: any, isShortened: boolean) {
    const fieldLengthMax = 40;

    let fieldNew = (field.label.indexOf('(') > 0 ? field.label.split(' (').slice(0, 2).join(' (') : field.label)
      .replace(' [collection]', '');

    // Optionally truncate the field name for the mat-chip-list so that the 'delete' button is visibile

    if (isShortened) {
      fieldNew = fieldNew.substr(0, fieldLengthMax);
    }

    return fieldNew;
  }

  // Filter editing

  setIncludeExclude(includeExclude) {
    this.behaviorIncludeExclude = includeExclude;

    // Set filters in state
    if (this.behaviorIncludeExclude === 'none') {
      this.conditions = [];
      this.setFilters();
    }
  }

  setAndOr(andOr) {
    this.behaviorAndOr = andOr;
  }

  getFieldsMatchingSearch() {
    // Get fields matching search string

    let search = '';

    if (this.form.controls.fieldInput.value) {
      search = this.form.controls.fieldInput.value.toLowerCase();
    }

    return this.filtersField.filter(f => search === '' || f.label.toLowerCase().indexOf(search) > -1);
  }

  addField(event: MatAutocompleteSelectedEvent) {
    // Allow only a single field to be selected

    if (!event.option) {
      return;
    }

    const fieldName = event.option.value;
    const field = this.filtersField.find(f => f.name === fieldName);

    // Set field

    this.filtersFieldSelected = [field];
    this.conditionEditing.field = field;
    this.setField(field.name);

    // Clear input

    this.form.get('fieldInput').setValue('');
    this.input.nativeElement.value = '';
  }

  setField(fieldName: string) {
    // Handle type of selected field

    // console.log('Add field', fieldName);

    const field = this.filtersField.find(f => f.name === fieldName);
    this.conditionEditing.field = field;

    if (this.conditionEditing.field.type.match(/^CURRENCY/)) {
      this.conditionEditing.field.type = 'CURRENCY';
    }

    // Set appropriate operators

    if (this.conditionEditing.field.type === 'TEXT') { // TEXT
      this.filtersOperator = this.filtersOperatorText;
      this.conditionEditing.operator = 'equal';
    } else { // 'NUMBER', 'CURRENCY', 'PERCENT', 'YEAR_MONTH_DAY'
      this.filtersOperator = this.filtersOperatorNumber;
      this.conditionEditing.operator = '>';
    }

    // Enable comparison operator control now that a field has been selected

    // Enable appropriate comparison value control
    this.enableFormFieldComparisonValue();

    // Clear comparison value
    if (this.conditionEditing.field.type === 'YEAR_MONTH_DAY') {
      this.form.get('filterComparisonValueDate').setValue(undefined);
    } else {
      this.form.get('filterComparisonValue').setValue(undefined);
    }
  }

  enableFormFieldComparisonValue() {
    // Enable appropriate comparison value control
    if (this.conditionEditing.field.type === 'YEAR_MONTH_DAY') {
      this.form.controls.filterComparisonValue.disable();
      this.form.controls.filterComparisonValueDate.disable(); // Disable to prevent input except through date-picker. It is validated manually.
    } else {
      this.form.controls.filterComparisonValueDate.disable();
      this.form.controls.filterComparisonValue.enable();
    }
  }

  removeFieldSelected(field) {
    this.filtersFieldSelected = [];
    this.form.controls.fieldInput.updateValueAndValidity();
  }

  focusFieldSelected() {
    // Focus on the input control so that typing is not necessary to show autoComplete

    this.input.nativeElement.focus();
  }

  setOperator(operator) {
    this.conditionEditing.operator = operator;

    // Enable appropriate comparison value control
    this.enableFormFieldComparisonValue();

    // There is no comparison value for the operator 'isWhiteSpace'
    if (this.conditionEditing.operator === 'isWhiteSpace') {
      this.form.controls.filterComparisonValue.disable();
      this.form.controls.filterComparisonValueDate.disable();
      this.form.get('filterComparisonValue').setValue(' '); // A value is required
    }
  }

  saveFilter() {
    // Save filter condition

    this.conditionEditing.name = this.form.get('filterName').value;
    const fieldName = this.filtersFieldSelected[0].name;

    this.conditionEditing.operator = this.form.get('filterComparisonOperator').value;

    // Set the proper data type for the filter condition value

    if (this.conditionEditing.field.type === 'YEAR_MONTH_DAY') {
      this.conditionEditing.value = this.form.get('filterComparisonValueDate').value;
    } else {
      this.conditionEditing.value = this.form.get('filterComparisonValue').value;

      // For operator 'in' convert to array of strings
      if (this.conditionEditing.operator === 'in') {
        this.conditionEditing.value = this.conditionEditing.value.split(',').map((v: string) => v.trim());
      }
    }

    switch (this.conditionEditing.field.type) {
      case 'TEXT':
        break;
      case 'NUMBER':
        this.conditionEditing.value = Number(this.conditionEditing.value);
        break;
      case 'CURRENCY':
        this.conditionEditing.value = Number(this.conditionEditing.value);
        break;
      case 'PERCENT':
        this.conditionEditing.value = Number(this.conditionEditing.value);
        break;
      case 'YEAR_MONTH_DAY':
        this.conditionEditing.value = new Date(this.conditionEditing.value);
        break;
    }

    const field = this.filtersField.find(f => f.name === fieldName);
    if (!field) {
      console.log('Filter field not found for name:', fieldName, this.filtersField);
    }
    this.conditionEditing.field = field;

    // console.log('Save filter condition:', this.conditionEditing, JSON.stringify(this.conditionEditing));

    if (this.isEditingIndex > -1) {
      this.conditions[this.isEditingIndex] = this.conditionEditing;
    } else {
      this.conditions.push(this.conditionEditing);
    }

    this.isEditing = false;
    this.isEditingIndex = -1;

    // Set filters in state
    this.setFilters();
  }

  getFilterFieldName(name: string) {
    if (this.filtersField && name) {
      const field = this.filtersField.find(f => f.name === name);

      if (field) {
        return field.label;
      }
    }

    return '';
  }

  getFilterOperator(filterCondition: FilterCondition, value: string) {
    if (value) {
      let operator;

      if (filterCondition.field.type === 'TEXT') {
        operator = this.filtersOperatorText.find(f => f.value === value);
      } else {
        operator = this.filtersOperatorNumber.find(f => f.value === value);
      }

      if (operator) {
        return operator.name;
      }
    }

    return '';
  }

  // Filter actions

  deleteFilter(index: number) {
    // Delete filter condition
    this.conditions.splice(index, 1);

    // Set filters in state
    if (this.conditions.length === 0) {
      this.behaviorIncludeExclude = 'none';
      this.setFilters();
    }
  }

  cancelFilter(): void {
    this.isEditing = false;
    this.isEditingIndex = -1;
  }

  addFilter() {
    // Add new filter condition and begin editing it

    this.conditionEditing = {
      name: '',
      field: {name: '', type: 'TEXT', label: '', description: ''},
      operator: undefined,
      value: undefined
    };

    this.filtersFieldSelected = [];

    this.form.reset({
      filterName: {value: this.conditionEditing.name, disabled: false},
      fieldInput: {value: '', disabled: false},
      filterComparisonOperator: {value: this.conditionEditing.operator, disabled: true},
      filterComparisonValue: {value: this.conditionEditing.value, disabled: false},
      filterComparisonValueDate: {value: this.conditionEditing.value, disabled: true}
    });

    this.isEditing = true;
    this.isEditingIndex = -1;
  }

  editFilter(filterCondition: FilterCondition, index: number) {
    // Edit condition at given index

    // console.log('Filter edit:', index, filterCondition);
    this.conditionEditing = filterCondition;

    if (this.conditionEditing.field.type === 'TEXT') {
      this.filtersOperator = this.filtersOperatorText;
    } else { // 'NUMBER', 'CURRENCY', 'PERCENT', 'YEAR_MONTH_DAY'
      this.filtersOperator = this.filtersOperatorNumber;
    }

    // Set condition comparison value, using a date when the field is a date

    let conditionValue = this.conditionEditing.value;

    if (this.conditionEditing.field.type === 'YEAR_MONTH_DAY') {
      if (this.conditionEditing.value instanceof Date) {
        conditionValue = this.conditionEditing.value;
      } else if (typeof (this.conditionEditing.value) === 'string') {
        conditionValue = new Date(this.conditionEditing.value);
      }
    }

    this.filtersFieldSelected = [this.conditionEditing.field];

    this.form.reset({
      filterName: {value: this.conditionEditing.name, disabled: false},
      fieldInput: {value: '', disabled: false},
      filterComparisonOperator: {value: this.conditionEditing.operator, disabled: false},
      filterComparisonValue: {value: conditionValue, disabled: false},
      filterComparisonValueDate: {value: conditionValue, disabled: false}
    });

    // Enable appropriate comparison value control
    this.enableFormFieldComparisonValue();

    // There is no comparison value for operator 'isWhiteSpace'
    if (this.conditionEditing.operator === 'isWhiteSpace') {
      this.form.controls.filterComparisonValue.disable();
      this.form.controls.filterComparisonValueDate.disable();
      this.form.get('filterComparisonValue').setValue(' '); // A value is required
    }

    this.isEditing = true;
    this.isEditingIndex = index;
  }

  // Filters set

  isValid(): boolean {
    if (this.isEditing) {
      return false;
    }

    return true;
  }

  setFilters() {
    const filtersObject = {
      behaviorIncludeExclude: this.behaviorIncludeExclude,
      behaviorAndOr: this.behaviorAndOr,
      conditions: this.conditions
    };

    this.store.dispatch(new SetImportFilter(filtersObject));
  }
}
