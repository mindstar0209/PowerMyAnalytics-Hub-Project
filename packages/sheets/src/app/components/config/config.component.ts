import {Component, ElementRef, OnInit, ViewChild} from '@angular/core';
import {Observable} from 'rxjs';
import {Select, Store} from '@ngxs/store';
import {SetConfigAction} from '../../store/report/report.actions';
import {TemplateStateModel} from '../../store/template/template.state';
import {SetTemplateApiDataConfigAction} from '../../store/template/template.actions';
import {FormControl} from '@angular/forms';
import {map, startWith} from 'rxjs/operators';

@Component({
  selector: 'app-config',
  templateUrl: './config.component.html',
  styleUrls: ['./config.component.scss'],
})
export class ConfigComponent implements OnInit {
  @Select(state => state.data.config) config$: Observable<any[]>;
  @Select(state => state.report.connector) connector$: Observable<string>;
  @Select(state => state.report.config) configValue$: Observable<any>;
  @Select(state => state.template) template$: Observable<any>;

  config: any[] = null;
  value: any = {};
  template: TemplateStateModel;

  // A single multiple-select control will have the ability to search and select/unselect all (for account selection)
  selectMultipleConfigName = '';
  selectMultipleOptionsAll = [];
  selectMultipleOptionsFiltered: Observable<any[]>;
  selectMultipleSelectedValues = [];
  selectMultipleControl = new FormControl();
  selectMultipleControlSearch = new FormControl();
  @ViewChild('search') selectMultipleSearchElement: ElementRef;

  constructor(private store: Store) {}

  ngOnInit() {
    // Set existing configuration value
    this.configValue$.subscribe((configValue: any) => {
      // console.log('Config value existing:', configValue);

      if (configValue !== null) {
        this.value = Object.assign({}, configValue); // Copy the read-only state object

        // console.log('selectMultipleConfigName:', this.selectMultipleConfigName);
        if (this.selectMultipleConfigName in this.value) {
          this.selectMultipleSelectedValues = this.value[this.selectMultipleConfigName];
          this.selectMultipleControl.patchValue(this.selectMultipleSelectedValues);
          // console.log('Set selected values on load:', this.selectMultipleSelectedValues);
        }
      } else {
        this.value = {};
        this.selectMultipleSelectedValues = [];
        this.selectMultipleControl.patchValue(this.selectMultipleSelectedValues);
      }
    });

    // Get configuration options for the connector
    this.config$.subscribe((config: any) => {
      this.config = config; // Added for template to allow null
      // console.log('Config:', this.config);

      if (config) {
        this.config = [];

        // The first multiple-select configuration item will have the ability to search and select/unselect all
        this.selectMultipleOptionsAll = [];
        this.selectMultipleConfigName = '';

        for (const row of config) {
          if (row.type === 'SELECT_SINGLE' || row.type === 'SELECT_MULTIPLE') {
            row.options.forEach(opt => {
              if (opt.value === '') {
                // Default option
                this.value[row.name] = opt.value;
              }

              // Identify the single multiple-select configuration item
              if (
                row.type === 'SELECT_MULTIPLE' &&
                (this.selectMultipleConfigName === '' || this.selectMultipleConfigName === row.name)
              ) {
                this.selectMultipleConfigName = row.name;
                this.selectMultipleOptionsAll.push(opt);
              }
            });
          }

          // Mutate config row to add additional properties
          const rowMutate = Object.assign({}, row);

          // Extract link from info text
          if (row.type === 'INFO' && row.displayName.indexOf('http') > -1) {
            rowMutate.url = this.extractUrl(row.displayName);
            rowMutate.displayName = row.displayName.replace(rowMutate.url, '');
          }

          this.config.push(rowMutate);
        }

        if (this.template && this.template.templateReportIndex > -1) {
          this.store.dispatch(new SetTemplateApiDataConfigAction(this.config));
          // console.log('Template set apiData config:', this.template.templateReportIndex);
        }
      }
    });

    // Handle multi-connector template
    this.template$.subscribe(template => {
      this.template = template;
    });

    // Handle searching for values in the single primary multi-select control
    this.selectMultipleOptionsFiltered = this.selectMultipleControlSearch.valueChanges.pipe(
      startWith<string>(''),
      map(name => this.getFilteredOptions(name))
    );
  }

  extractUrl(message: string): string {
    // Extract link from message
    const alertUrlStart = message.indexOf('http');

    let alertUrlEnd = message.indexOf(' ', alertUrlStart + 1);
    if (alertUrlEnd === -1) {
      alertUrlEnd = message.length - 1;
    }

    const url = message.substr(alertUrlStart, alertUrlEnd - alertUrlStart + 1);
    return url;
  }

  getFilteredOptions(name: string): string[] {
    // Get filtered options for the single multi-select control
    const filterValue = name.toLowerCase();
    const filteredList = this.selectMultipleOptionsAll.filter(
      option => option.label.toLowerCase().indexOf(filterValue) > -1
    );
    // console.log('Filter:', filterValue, this.selectMultipleOptionsAll, filteredList);

    // Each time the search value changes and the 'selectMultipleOptionsFiltered' observable emits a new set of options, the
    // select control rebuilds itself with the new set of options. In order to retain the selection state of the control, it is
    // necessary to re-patch its state with the selected values
    this.selectMultipleControl.patchValue(this.selectMultipleSelectedValues);

    // Handle optional configuration item, excluding the item when no values are selected
    const configItem = this.config.find(c => c.name === this.selectMultipleConfigName);
    if (
      configItem &&
      configItem.displayName.toLowerCase().indexOf('optional') !== -1 &&
      this.selectMultipleSelectedValues.length === 0
    ) {
      delete this.value[this.selectMultipleConfigName];
    } else {
      this.value[this.selectMultipleConfigName] = this.selectMultipleSelectedValues;
    }

    return filteredList;
  }

  selectionChange(event) {
    // Add or remove a selected option for the single multi-select control
    if (event.isUserInput) {
      this.selectMultipleSelectedValues = Array.from(this.selectMultipleSelectedValues);

      if (event.source.selected) {
        this.selectMultipleSelectedValues.push(event.source.value);
      } else {
        const index = this.selectMultipleSelectedValues.indexOf(event.source.value);
        this.selectMultipleSelectedValues.splice(index, 1);
      }

      // Handle optional configuration item, excluding the item when no values are selected
      const configItem = this.config.find(c => c.name === this.selectMultipleConfigName);
      if (
        configItem &&
        configItem.displayName.toLowerCase().indexOf('optional') !== -1 &&
        this.selectMultipleSelectedValues.length === 0
      ) {
        delete this.value[this.selectMultipleConfigName];
      } else {
        this.value[this.selectMultipleConfigName] = this.selectMultipleSelectedValues;
        // console.log('Update selected values:', this.selectMultipleSelectedValues);
      }
    }
  }

  toggleAllSelectionPrimary() {
    // Select/unselect all for the primary multi-select control
    const selectedBefore = this.selectMultipleControl.value.filter(o => o !== ''); // Ignore blank value used for 'Select/Unselect All' option

    if (selectedBefore.length === 0) {
      this.selectMultipleSelectedValues = this.selectMultipleOptionsAll.map(o => o.value);
    } else {
      this.selectMultipleSelectedValues = [];
    }

    // console.log('toggleAllSelection:', this.selectMultipleControl.value, selectedBefore, this.selectMultipleSelectedValues);
    this.selectMultipleControl.patchValue(this.selectMultipleSelectedValues);

    // Handle optional configuration item, excluding the item when no values are selected
    const configItem = this.config.find(c => c.name === this.selectMultipleConfigName);
    if (
      configItem &&
      configItem.displayName.toLowerCase().indexOf('optional') !== -1 &&
      this.selectMultipleSelectedValues.length === 0
    ) {
      delete this.value[this.selectMultipleConfigName];
    } else {
      this.value[this.selectMultipleConfigName] = this.selectMultipleSelectedValues;
    }
  }

  toggleAllSelection(row: any) {
    // Select/unselect all for secondary multi-select control
    if (this.value[row.name] && this.value[row.name].filter(o => o !== '').length > 0) {
      // Ignore blank value used for 'Select/Unselect All' option
      // Handle optional configuration item, excluding the item when no values are selected
      if (row.displayName.toLowerCase().indexOf('optional') !== -1) {
        delete this.value[row.name];
      } else {
        this.value[row.name] = [];
      }
    } else {
      this.value[row.name] = row.options.map(o => o.value);
    }
  }

  openedChange(e) {
    // Clear search textbox for the single multi-select control when it opens
    this.selectMultipleControlSearch.patchValue('');

    // Focus on search textbox
    if (e === true) {
      this.selectMultipleSearchElement.nativeElement.focus();
    }
  }

  clearSearch(event) {
    event.stopPropagation();
    this.selectMultipleControlSearch.patchValue('');
  }

  getOptionLabel(options: any[], optionValue: string) {
    const option = options.find(o => o.value === optionValue);
    if (option) {
      return option.label;
    } else {
      return '';
    }
  }

  isValid() {
    if (!this.config) {
      return false;
    }

    let valid = true;

    // Handle either-or requirement. E.G. For GMB: "Select Accounts **OR** Individual Locations"
    let selectedCountRequired = 0; // Required number of config items (excluding optional ones)
    let selectedCount = 0;
    this.config.forEach(row => {
      if (row.type === 'INFO' && row.displayName.indexOf('**OR**') > -1) {
        selectedCountRequired = 1;
      }
    });

    this.config.forEach(row => {
      // Some configuration items are optional
      if (row.displayName.toLowerCase().indexOf('optional') === -1) {
        if (row.type === 'TEXTINPUT') {
          if (!(row.name in this.value)) {
            valid = false;
          }
        } else if (row.type === 'SELECT_SINGLE') {
          if (!(row.name in this.value)) {
            valid = false;
          } else {
            selectedCount++;
          }
        } else if (row.type === 'SELECT_MULTIPLE') {
          if (!(row.name in this.value) || this.value[row.name].length === 0) {
            valid = false;
          } else {
            selectedCount++;
          }
        }
      }
    });

    if (selectedCountRequired > 0) {
      // Enforce required number of selected config items
      // console.log('Selected count requirement:', selectedCountRequired, selectedCount);
      valid = false;
      if (selectedCount === selectedCountRequired) {
        valid = true;
      }
    }

    return valid;
  }

  setConfig() {
    // console.log('setConfig', this.value);
    this.store.dispatch(new SetConfigAction(this.value));
  }

  connectorImage(logoName: string) {
    return `https://hub.powermyanalytics.com/assets/images/providers/${logoName}.svg`;
  }
}
