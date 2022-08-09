import {Component, ElementRef, ViewChild} from '@angular/core';
import {FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators} from '@angular/forms';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {SetActiveTab, SetFiltersAction} from '../../store/report/report.actions';
import {FilterCondition, FilterField} from '../../services/report.types';
import {MatAutocompleteSelectedEvent} from '@angular/material/autocomplete';
import {PMAService} from '../../services/pma.service.interface';
import {TemplateStateModel} from '../../store/template/template.state';
import {SetTemplateCompletedFilters} from '../../store/template/template.actions';
import {FieldsService} from '../../services/fields.service';

@Component({
  selector: 'app-filters',
  templateUrl: './filters.component.html',
  styleUrls: ['./filters.component.scss']
})
export class FiltersComponent {
  @Select(state => state.data.schema) schema$: Observable<any[]>;
  @Select(state => state.report.fields) fields$: Observable<any>;
  @Select(state => state.report.filters) filters$: Observable<any>;
  @Select(state => state.template) template$: Observable<any>;

  @ViewChild('input', {static: false}) input: ElementRef;

  // Schema

  schema: any[];
  allowFieldsFormula = true;

  // Filter definition

  behaviorIncludeExclude = 'include'; // ['include', 'exclude']
  behaviorAndOr = 'and'; // ['and', 'or']
  conditions: FilterCondition[] = [];
  conditionEditing: FilterCondition;
  isEditing = false;
  isEditingIndex = -1;
  form: FormGroup;

  // Filter options

  filtersInclude: any[] = [
    {name: 'Include data', value: 'include'},
    {name: 'Exclude data', value: 'exclude'}
  ];

  filtersAndOr: any[] = [
    {name: 'And', value: 'and'},
    {name: 'Or', value: 'or'}
  ];

  filtersField: FilterField[] = []; // All available fields
  filtersFieldSelected: FilterField[] = []; // Selected field for filter (only 1 will be allowed)
  fieldsSelected: string[] = []; // Selected report fields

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

  template: TemplateStateModel;

  constructor(private store: Store, private pmaService: PMAService, public fieldsService: FieldsService) {
    // Schema
    this.schema$.subscribe(schema => {
      this.schema = null;

      if (schema && Array.isArray(schema)) { // When there is an error retrieving the schema it is not an array
        this.schema = schema;
      }
    });

    // Filters
    this.filters$.subscribe(filtersObject => {
      if (filtersObject && filtersObject.conditions) {
        this.conditions = [];
        this.behaviorIncludeExclude = filtersObject.behaviorIncludeExclude;
        this.behaviorAndOr = filtersObject.behaviorAndOr;

        filtersObject.conditions.forEach(f => this.conditions.push(Object.assign({}, f))); // Copy the read-only state object
        // console.log('Filters set from state:', this.behaviorIncludeExclude, this.behaviorAndOr, this.conditions);
      } else {
        this.conditions = [];
        this.behaviorIncludeExclude = 'include';
        this.behaviorAndOr = 'and';

        // Ensure filters are set in state because this report step can be skipped
        this.setFiltersInState();
      }
    });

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

    // Fields selected
    this.fields$.subscribe(fields => {
      if (fields) {
        this.fieldsSelected = fields;

        // Get available fields for filtering
        this.updateAvailableFields();

        // Sort available fields alphabetically, putting selected report fields at top of list for convenience
        this.filtersField.sort((a, b) => {
          if (this.fieldsSelected.indexOf(a.name) > -1 && this.fieldsSelected.indexOf(b.name) > -1) {
            return a.label < b.label ? -1 : 1;
          } else if (this.fieldsSelected.indexOf(a.name) > -1) {
            return -1;
          } else if (this.fieldsSelected.indexOf(b.name) > -1) {
            return 1;
          }

          return a.label.toLowerCase() < b.label.toLowerCase() ? -1 : 1;
        });
      }
    });

    // Template state
    this.template$.subscribe(template => {
      this.template = template;
    });
  }

  updateAvailableFields() {
    // First get fields which have a 'semantics' member
    const fieldsAll = this.schema.filter(f => 'semantics' in f);

    // Get fields compatible with the selected report fields
    const fieldsSelected = fieldsAll.filter(f => this.fieldsSelected.indexOf(f.name) > -1);
    const fieldsAvailableUnselected = this.fieldsService.getAvailableFields(fieldsAll, fieldsSelected);
    const fieldsAvailableAll = fieldsSelected.concat(fieldsAvailableUnselected);

    // Get data type for available fields
    this.filtersField = [];

    fieldsAvailableAll.forEach(field => {
      let type = '';

      if (field.formula && this.allowFieldsFormula) {
        // Formula field, may not have the semanticType property
        if (field.semantics.semanticType) {
          type = field.semantics.semanticType;
        } else {
          type = field.semantics.semanticGroup;

          if (type === 'NUMERIC') {
            type = 'NUMBER';
          }
        }
      } else {
        // Regular field, should have semanticType property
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
    });
  }

  filterValidator: ValidatorFn = (control: FormGroup): ValidationErrors | null => {
    if (this.conditionEditing) {
      // Validate field selected

      if (this.filtersFieldSelected.length !== 1) {
        return {errorFieldMissing: 'Select a field'};
      }

      switch (this.conditionEditing.field.type) {
        case 'TEXT':
          break;

        case 'NUMBER':
        case 'CURRENCY':
        case 'PERCENT':
          const filterComparisonValue = control.get('filterComparisonValue');

          if (!filterComparisonValue.value || isNaN(Number(filterComparisonValue.value))) {
            return {errorFieldNotNumeric: 'The value must be a number'};
          }
          break;

        case 'YEAR_MONTH_DAY':
          const filterComparisonValueDate = control.get('filterComparisonValueDate');
          // console.log('Validate date:', typeof(filterComparisonValueDate.value), filterComparisonValueDate.value);

          if (!(filterComparisonValueDate.value instanceof Date)) {
            return {errorFieldNotDate: 'Choose a date'};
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

    this.form.get('filterComparisonOperator').setValue(this.conditionEditing.operator);
    this.form.controls.filterComparisonOperator.enable();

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
        this.conditionEditing.value = this.pmaService.getStringFromDate(this.conditionEditing.value);
        break;
    }

    const field = this.filtersField.find(f => f.name === fieldName);
    if (!field) {
      console.log('Filter field not found for name:', fieldName, this.filtersField);
    }
    this.conditionEditing.field = field;

    // console.log('Save filter:', this.conditionEditing, JSON.stringify(this.conditionEditing));

    if (this.isEditingIndex > -1) {
      this.conditions[this.isEditingIndex] = this.conditionEditing;
    } else {
      this.conditions.push(this.conditionEditing);
    }

    this.isEditing = false;
    this.isEditingIndex = -1;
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

  getFilterOperator(filter: FilterCondition, value: string) {
    if (value) {
      let operator;

      if (filter.field.type === 'TEXT') {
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
    this.conditions.splice(index, 1);
  }

  cancelFilter(): void {
    this.isEditing = false;
    this.isEditingIndex = -1;
  }

  addFilter() {
    // Add new filter condition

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

  editFilter(filter: FilterCondition, index: number) {
    // Edit condition at given index

    // console.log('Filter edit:', index, filter);
    this.conditionEditing = filter;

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
        conditionValue = this.pmaService.getDateFromString(this.conditionEditing.value);
        // console.log('Filter condition date from string:', this.conditionEditing.value, conditionValue);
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

  setFiltersInState() {
    const filtersObject = {
      behaviorIncludeExclude: this.behaviorIncludeExclude,
      behaviorAndOr: this.behaviorAndOr,
      conditions: this.conditions
    };

    this.store.dispatch(new SetFiltersAction(filtersObject));
  }

  setFilters() {
    this.setFiltersInState();

    if (this.template.action === 'edit') {
      // Template report editing does not allow configuration of the fields or options, so update template report now that the filters are selected
      this.store.dispatch(new SetTemplateCompletedFilters());
    } else {
      // Next step for regular report
      this.store.dispatch(new SetActiveTab('options'));
    }
  }
}
