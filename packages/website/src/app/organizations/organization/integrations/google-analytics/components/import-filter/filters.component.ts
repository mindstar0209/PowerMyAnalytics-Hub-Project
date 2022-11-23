import {Component, ElementRef, ViewChild} from '@angular/core';
import {FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators} from '@angular/forms';
import {Select, Store} from '@ngxs/store';
import {MatAutocompleteSelectedEvent} from '@angular/material/autocomplete';
import {Observable} from 'rxjs';
import {filter, first, map, takeUntil, tap} from 'rxjs/operators';
import {GoogleAnalyticsStateModel} from '@store/google-analytics/google-analytics.state';
import {BaseComponent} from '@shared/components/base/base.component';
import {SetImportFilter} from '@core/store/google-analytics/google-analytics.actions';
import {TranslocoService} from '@ngneat/transloco';
import {
  ReportFilter,
  ReportFilterConditionGroup,
  ReportFilterConditionEdit,
  FilterField,
} from '@pma/shared/types/filter/filter';
import {FilterUtils} from '@pma/shared/utils/filter/filter';
import {cloneDeep, uniq} from 'lodash';
import {v4 as uuid} from 'uuid';

@Component({
  selector: 'app-filters',
  templateUrl: './filters.component.html',
  styleUrls: ['./filters.component.scss'],
})
export class FiltersComponent extends BaseComponent {
  @Select(state => state.googleAnalytics) googleAnalytics$: Observable<GoogleAnalyticsStateModel>;

  @ViewChild('input', {static: false}) input: ElementRef;

  // Schema
  allowFieldsFormula = true;

  // Filter definition
  isFilterImport: boolean;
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
    impressions: 'Ad Impressions',
  };

  constructor(private store: Store, private transloco: TranslocoService) {
    super();

    // Empty filter
    this.filterEmpty = {conditionGroups: []};
    this.filter = this.filterEmpty;
    this.isFilterImport = false;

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

    // Get filters from state
    this.googleAnalytics$
      .pipe(
        filter(state => state.isImportInitialized),
        first(),
        map((state: GoogleAnalyticsStateModel) => state.import.settingsForm.model.connector.filter),
        tap(filtersObjectJson => {
          console.log('Filter from state (JSON):', filtersObjectJson);

          if (filtersObjectJson) {
            const filtersObject = JSON.parse(filtersObjectJson);
            if (filtersObject) {
              if (filtersObject.conditions) {
                // Convert legacy filter to new format
                this.filter = FilterUtils.migrateFilter(filtersObject);
                this.setFilters();
              } else if (filtersObject.conditionGroups) {
                // Copy the read-only state object
                this.filter = cloneDeep(filtersObject);
                this.conditionGroupsSort();
              }

              this.isFilterImport = this.filter.conditionGroups.length > 0;
              console.log('Filter from state (migrated):', this.filter);
            }
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Get available fields for filtering
    this.filtersField = [];
    Object.keys(this.fieldsGoogleAnalytics).forEach((field: string) => {
      let type = 'TEXT';

      if (['adCost', 'adClicks', 'impressions'].indexOf(field) > -1) {
        type = 'NUMBER';
      }

      this.filtersField.push({
        type,
        label: this.fieldsGoogleAnalytics[field],
        name: 'ga:' + field,
        description: field,
      });
    });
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
    const conditionGroupId = uuid();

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
      this.isFilterImport = false;
    }

    this.setFilters();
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
    this.setFilters();
  }

  conditionAdd(groupId: string) {
    const group = this.filter.conditionGroups.find(g => g.groupId === groupId);
    const conditionId = uuid();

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
        conditionValue = new Date(this.conditionEditing.value);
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
        this.conditionEditing.value = new Date(this.conditionEditing.value);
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
    this.setFilters();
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
    if (this.editingConditionId !== '') {
      return false;
    }
    return true;
  }

  canAddFilterGroup(): boolean {
    if (this.editingConditionId !== '') {
      return false;
    }
    return true;
  }

  // Filters set

  isValid(): boolean {
    if (this.editingGroupId !== '') {
      return false;
    }

    return true;
  }

  setFilters() {
    this.store.dispatch(new SetImportFilter(this.filter));
  }

  setIsFilterImport() {
    if (this.isFilterImport) {
      this.setFilters();
    } else {
      this.store.dispatch(new SetImportFilter(this.filterEmpty));
    }
  }
}
