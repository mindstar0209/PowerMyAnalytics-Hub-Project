import {Component, ElementRef, ViewChild} from '@angular/core';
import {FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators} from '@angular/forms';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {SetActiveTab, SetFiltersAction} from '../../store/report/report.actions';
import {MatAutocompleteSelectedEvent} from '@angular/material/autocomplete';
import {PMAService} from '../../services/pma.service.interface';
import {TemplateStateModel} from '../../store/template/template.state';
import {SetTemplateCompletedFilters} from '../../store/template/template.actions';
import {FieldsService} from '../../services/fields.service';
import {cloneDeep, uniq} from 'lodash';
import {DeleteFilter, UpdateFilter} from '../../store/api-data/api-data.actions';
import {
  ReportFilterConditionEdit,
  ReportFilterConditionGroup,
  FilterField,
  ReportFilter,
} from '@pma/shared/types/filter/filter';
import {ReportFilterDocument} from '../../types/report.types';
import {FilterUtils} from '@pma/shared/utils/filter/filter';

@Component({
  selector: 'app-filters',
  templateUrl: './filters.component.html',
  styleUrls: ['./filters.component.scss'],
})
export class FiltersComponent {
  @Select(state => state.data.schema) schema$: Observable<any[]>;
  @Select(state => state.data.reportFilters) reportFilters$: Observable<any[]>;
  @Select(state => state.report.fields) fields$: Observable<any>;
  @Select(state => state.report.filters) filters$: Observable<any>;
  @Select(state => state.template) template$: Observable<any>;

  @ViewChild('input', {static: false}) input: ElementRef;

  // Schema
  schema: any[];
  allowFieldsFormula = true;

  // Filter definition
  filterEmpty: ReportFilter;
  filter: ReportFilter;
  editingGroupId = '';
  editingConditionId = '';
  conditionEditing: ReportFilterConditionEdit;
  form: FormGroup;

  filtersInclude: any[] = [
    {name: 'Include data', value: 'include'},
    {name: 'Exclude data', value: 'exclude'},
  ];

  filtersField: FilterField[] = []; // All available fields
  filtersFieldSelected: FilterField[] = []; // Selected field for filter (only 1 will be allowed)
  fieldsSelected: string[] = []; // Selected report fields

  filtersOperator: any[];
  filtersOperatorText: any[] = [
    {name: 'Equal to', nameShort: 'Equals', value: 'equal'},
    {name: 'Starts with', nameShort: 'Starts with', value: 'startsWith'},
    {name: 'Contains', nameShort: 'Contains', value: 'contains'},
    {name: 'Is whitespace (blank)', nameShort: 'Is blank', value: 'isWhiteSpace'},
    {name: 'Regex (case-insensitive)', nameShort: 'Regex', value: 'regexMatch'},
    {name: 'Regex (case-sensitive)', nameShort: 'Regex', value: 'regexMatchSensitive'},
    {name: 'In comma-separated list', nameShort: 'In List', value: 'in'},
  ];

  filtersOperatorNumber: any[] = [
    {name: 'Equal to (=)', nameShort: '=', value: '='},
    {name: 'Greater than (>)', nameShort: '>', value: '>'},
    {name: 'Greater than or equal to (>=)', nameShort: '>=', value: '>='},
    {name: 'Less than (<)', nameShort: '<', value: '<'},
    {name: 'Less than or equal to (<=)', nameShort: '<=', value: '<='},
  ];

  template: TemplateStateModel;

  // Report filter templates
  reportFilters: ReportFilterDocument[] = [];
  reportFilterId = ''; // Copy selected template
  reportFilterName = ''; // Save template name
  isTemplateCopy = false;
  isTemplateSave = false;

  constructor(private store: Store, private pmaService: PMAService, public fieldsService: FieldsService) {
    // Empty filter
    this.filterEmpty = {conditionGroups: []};
    this.filter = this.filterEmpty;

    // Filter condition editing form
    this.form = new FormGroup(
      {
        fieldInput: new FormControl(null),
        filterComparisonOperator: new FormControl(null, {validators: [Validators.required]}),
        filterComparisonValue: new FormControl(null, {validators: [Validators.required]}),
        filterComparisonValueDate: new FormControl(null, {validators: [Validators.required]}),
      },
      {validators: this.filterValidator.bind(this)}
    );

    // Schema
    this.schema$.subscribe(schema => {
      this.schema = null;

      if (schema && Array.isArray(schema)) {
        // When there is an error retrieving the schema it is not an array
        this.schema = schema;
      }
    });

    // Get filters from state
    this.filters$.subscribe(filtersObject => {
      // console.log('Filters from state:', filtersObject);

      if (filtersObject && filtersObject.conditions) {
        // Convert legacy filter to new format
        this.filter = FilterUtils.migrateFilter(filtersObject);
        this.setFiltersInState();
      } else if (filtersObject && filtersObject.conditionGroups) {
        this.filter = cloneDeep(filtersObject); // Copy the read-only state object
        this.conditionGroupsSort();
        // console.log('Filters from state:', this.filter);
      } else {
        this.filter = this.filterEmpty;
        this.setFiltersInState();
      }
    });

    // Get available fields for filtering
    this.fields$.subscribe(fields => {
      if (fields) {
        this.fieldsSelected = fields;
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

    // Report filter templates for the current report's organization and connector
    this.reportFilters$.subscribe(reportFilters => {
      const organizationId = this.store.snapshot().report.organizationId;
      const connector = this.store.snapshot().report.connector;

      this.reportFilters = reportFilters
        .filter(f => f.organizationId === organizationId && f.connector === connector)
        .sort((a, b) => (a.name > b.name ? 1 : -1));
      // console.log('Filters for current report:', organizationId, connector, this.reportFilters);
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

        if (type.match(/^CURRENCY/)) {
          // CURRENCY_USD
          type = 'CURRENCY';
        }
      }

      // Add field for filtering
      this.filtersField.push({
        type,
        label: this.cleanFieldName(field, false),
        name: field.name,
        description: field.description,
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
  };

  cleanFieldName(field: any, isShortened: boolean) {
    const fieldLengthMax = 40;

    let fieldNew = (
      field.label.indexOf('(') > 0 ? field.label.split(' (').slice(0, 2).join(' (') : field.label
    ).replace(' [collection]', '');

    // Optionally truncate the field name for the mat-chip-list so that the 'delete' button is visibile

    if (isShortened) {
      fieldNew = fieldNew.substr(0, fieldLengthMax);
    }

    return fieldNew;
  }

  // Condition editing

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
    if (this.conditionEditing.field.type === 'TEXT') {
      // TEXT
      this.filtersOperator = this.filtersOperatorText;
      this.conditionEditing.operator = 'equal';
    } else {
      // 'NUMBER', 'CURRENCY', 'PERCENT', 'YEAR_MONTH_DAY'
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

  getFilterFieldName(name: string) {
    if (this.filtersField && name) {
      const field = this.filtersField.find(f => f.name === name);
      if (field) {
        return field.label;
      }
    }

    return '';
  }

  getFilterOperator(filterCondition: ReportFilterConditionEdit, value: string, isShortName = false) {
    if (value) {
      let operator;
      if (filterCondition.field.type === 'TEXT') {
        operator = this.filtersOperatorText.find(f => f.value === value);
      } else {
        operator = this.filtersOperatorNumber.find(f => f.value === value);
      }

      if (operator) {
        if (isShortName) {
          return operator.nameShort;
        } else {
          return operator.name;
        }
      }
    }

    return '';
  }

  // Condition group editing

  conditionGroupAdd() {
    // Add a condition group with a single new condition and begin editing it
    const conditionGroupId = this.pmaService.getGuid();

    this.filter.conditionGroups.unshift({
      groupId: conditionGroupId,
      includeExclude: 'include',
      conditionsEditing: [],
    } as ReportFilterConditionGroup);

    this.conditionAdd(conditionGroupId);
  }

  conditionGroupDelete(groupId: string) {
    if (this.editingGroupId === groupId) {
      this.conditionEditFinish();
    }

    const index = this.filter.conditionGroups.findIndex(g => g.groupId === groupId);
    this.filter.conditionGroups.splice(index, 1);

    if (this.filter.conditionGroups.length === 0) {
      this.filter = this.filterEmpty;
    }

    this.setFiltersInState();
  }

  conditionGroupsSort() {
    this.filter.conditionGroups.sort((a, b) => (a.includeExclude === 'include' ? -1 : 1)); // Include groups come first
  }

  conditionGroupSetIncludExclude() {
    this.conditionGroupsSort();
  }

  conditionGroupGetOperator(index: number): string {
    const groupBefore = this.filter.conditionGroups[index - 1];
    const groupAfter = this.filter.conditionGroups[index];

    if (groupBefore.includeExclude === groupAfter.includeExclude) {
      return 'OR';
    } else {
      return 'AND';
    }
  }

  conditionDelete(groupId: string, conditionId: string) {
    const group = this.filter.conditionGroups.find(g => g.groupId === groupId);
    const index = group.conditionsEditing.findIndex((c: ReportFilterConditionEdit) => c.conditionId === conditionId);
    group.conditionsEditing.splice(index, 1);
    this.setFiltersInState();
  }

  conditionAdd(groupId: string) {
    const group = this.filter.conditionGroups.find(g => g.groupId === groupId);
    const conditionId = this.pmaService.getGuid();

    group.conditionsEditing.push({
      conditionId,
      field: {name: '', type: '', label: '', description: ''},
      operator: undefined,
      value: undefined,
    } as ReportFilterConditionEdit);

    this.conditionEdit(groupId, conditionId);
  }

  conditionEdit(groupId: string, conditionId: string) {
    // Clone the condition and start editing it
    const group = this.filter.conditionGroups.find(g => g.groupId === groupId);
    this.conditionEditing = cloneDeep(
      group.conditionsEditing.find((c: ReportFilterConditionEdit) => c.conditionId === conditionId)
    );
    // console.log('Condition edit:', groupId, conditionId, group, this.conditionEditing);

    if (this.conditionEditing.field.type === 'TEXT') {
      this.filtersOperator = this.filtersOperatorText;
    } else {
      // 'NUMBER', 'CURRENCY', 'PERCENT', 'YEAR_MONTH_DAY'
      this.filtersOperator = this.filtersOperatorNumber;
    }

    // Set condition comparison value, using a date when the field is a date
    let conditionValue = this.conditionEditing.value;

    if (this.conditionEditing.field.type === 'YEAR_MONTH_DAY') {
      if (this.conditionEditing.value instanceof Date) {
        conditionValue = this.conditionEditing.value;
      } else if (typeof this.conditionEditing.value === 'string') {
        conditionValue = this.pmaService.getDateFromString(this.conditionEditing.value);
      }
    }

    this.filtersFieldSelected = this.conditionEditing.field.name === '' ? [] : [this.conditionEditing.field];

    this.form.reset({
      fieldInput: {value: '', disabled: false},
      filterComparisonOperator: {value: this.conditionEditing.operator, disabled: false},
      filterComparisonValue: {value: conditionValue, disabled: false},
      filterComparisonValueDate: {value: conditionValue, disabled: false},
    });

    // Enable appropriate comparison value control
    this.enableFormFieldComparisonValue();

    // There is no comparison value for operator 'isWhiteSpace'
    if (this.conditionEditing.operator === 'isWhiteSpace') {
      this.form.controls.filterComparisonValue.disable();
      this.form.controls.filterComparisonValueDate.disable();
      this.form.get('filterComparisonValue').setValue(' '); // A value is required
    }

    this.editingGroupId = groupId;
    this.editingConditionId = conditionId;
  }

  conditionEditFinish() {
    this.editingGroupId = '';
    this.editingConditionId = '';
  }

  conditionEditCancel() {
    // Remove the condition if it is not valid
    if (!this.form.valid) {
      this.conditionDelete(this.editingGroupId, this.editingConditionId);
    }

    // Remove the condition group if it has no conditions
    const group = this.filter.conditionGroups.find(g => g.groupId === this.editingGroupId);
    if (group.conditionsEditing.length === 0) {
      this.conditionGroupDelete(this.editingGroupId);
    }

    // Stop editing
    this.conditionEditFinish();
  }

  conditionEditSave() {
    // Save filter condition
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
    // console.log('Condition save:', this.conditionEditing, JSON.stringify(this.conditionEditing));

    // Assign the updated condition
    const group = this.filter.conditionGroups.find(g => g.groupId === this.editingGroupId);
    const conditionIndex = group.conditionsEditing.findIndex(
      (c: ReportFilterConditionEdit) => c.conditionId === this.editingConditionId
    );
    group.conditionsEditing[conditionIndex] = this.conditionEditing;

    this.conditionEditFinish();
    this.setFiltersInState();
  }

  conditionIsValid(): boolean {
    // Require that all conditions in the group are for either dimensions or metrics, but not a mix
    const metricTypes = ['NUMBER', 'CURRENCY', 'PERCENT'];

    // Check conditions not being edited
    const group = this.filter.conditionGroups.find(g => g.groupId === this.editingGroupId);
    const groupConditionsAreMetrics = group.conditionsEditing
      .filter((c: ReportFilterConditionEdit) => c.conditionId !== this.editingConditionId)
      .map((c: ReportFilterConditionEdit) => metricTypes.indexOf(c.field.type) > -1);

    // Check condition being edited
    if (this.conditionEditing.field.type !== '') {
      const fieldEditingisMetric = metricTypes.indexOf(this.conditionEditing.field.type) > -1;
      groupConditionsAreMetrics.push(fieldEditingisMetric);
    }

    // Are all metrics or all dimensions?
    if (uniq(groupConditionsAreMetrics).length > 1) {
      return false;
    }
    return true;
  }

  canEdit(): boolean {
    if (this.editingConditionId !== '' || this.isTemplateSave) {
      return false;
    }
    return true;
  }

  canAddFilterGroup(): boolean {
    if (this.editingConditionId !== '' || this.isTemplateSave || this.isTemplateCopy) {
      return false;
    }
    return true;
  }

  // Filter template management

  canManageTemplates(): boolean {
    // Don't show menu when editing a condition or when already managing templates
    if (this.isTemplateCopy || this.isTemplateSave || this.editingConditionId !== '') {
      return false;
    }

    // Show menu if there are filter conditions to be saved as a template OR if templates exist for the current report's organization/connector
    if (this.filter.conditionGroups.length > 0 || this.reportFilters.length > 0) {
      return true;
    }

    return false;
  }

  filterTemplateManageCopy() {
    this.isTemplateCopy = true;
    this.reportFilterId = '';
  }

  filterTemplateManageSave() {
    this.isTemplateSave = true;
    this.reportFilterName = '';
  }

  filterTemplateManageCancel() {
    this.isTemplateCopy = false;
    this.isTemplateSave = false;
  }

  filterTemplateCopy() {
    const reportFilter = this.reportFilters.find(t => t.id === this.reportFilterId);
    if (reportFilter) {
      this.filter = JSON.parse(reportFilter.filterJson);
      this.conditionGroupsSort();
      this.isTemplateCopy = false;
      this.setFiltersInState();
    }
  }

  filterTemplateUpdate() {
    const organizationId = this.store.snapshot().report.organizationId;
    const connector = this.store.snapshot().report.connector;
    const filterJson = JSON.stringify(this.filter);
    this.store.dispatch(new UpdateFilter(this.reportFilterName, filterJson, organizationId, connector));
    this.isTemplateSave = false;
  }

  filterTemplateDelete() {
    const organizationId = this.store.snapshot().report.organizationId;
    this.store.dispatch(new DeleteFilter(this.reportFilterId, organizationId));
    this.reportFilterId = '';
    this.isTemplateCopy = false;
  }

  // Filters set

  isValid(): boolean {
    if (this.editingGroupId !== '') {
      return false;
    }

    return true;
  }

  setFiltersInState() {
    this.store.dispatch(new SetFiltersAction(this.filter));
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
