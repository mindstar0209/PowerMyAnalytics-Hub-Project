import {Component, Input, OnInit} from '@angular/core';
import {ConfigItem} from '@pma/shared/types/connector';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {distinctUntilChanged, filter, tap} from 'rxjs/operators';

@Component({
  selector: 'app-config-form',
  templateUrl: './config-form.component.html',
  styleUrls: ['./config-form.component.scss']
})
export class ConfigFormComponent implements OnInit {

  @Input() fields: ConfigItem[];
  @Input() form: FormGroup;
  @Input() integration: string = null;
  @Input() isStyleFill = false;

  accounts: string[] = []; // Selected accounts

  constructor() {
  }

  ngOnInit() {
    // Remove existing form controls
    const controlNames = Object.keys(this.form.controls);
    controlNames.forEach(controlName => this.form.removeControl(controlName));

    // Add appropriate form controls
    this.fields.filter(this.isField.bind(this)).forEach(field => {
      const defaultValue = field.type === 'CHECKBOX' ? field.default || false : (field.type === 'TEXTINPUT' ? '' : null);
      const validators = field.type !== 'INFO_LIST' && field.optional ? [this.noWhitespaceValidator] : [Validators.required, this.noWhitespaceValidator];
      this.form.registerControl(field.name, new FormControl(defaultValue, validators));
    });

    this.initializeSqlIntegration();
  }

  isField(field) {
    // Handle selection of subaccounts for SQL integration, using only the first field (if it is not currency)
    if (this.integration && this.integration === 'sql') {
      if (field.name === this.fields[0].name && field.name !== 'currency') {
        return true;
      } else {
        return false;
      }
    }

    return (!this.integration || !field.integrations || !(this.integration in field.integrations) || field.integrations[this.integration]) && field.type !== 'INFO_LIST';
  }

  public noWhitespaceValidator(control: FormControl) {
    if (typeof control.value !== 'string') {
      return null;
    }
    const value = control.value || '';
    const isWhitespace = value.trim().length !== value.length;
    return isWhitespace ? {whitespace: true} : null;
  }

  getFirstFormControl() {
    const controlNames = Object.keys(this.form.controls);
    const firstControlName = controlNames.length > 0 ? controlNames[0] : null;
    return firstControlName ? this.form.get(firstControlName) : null;
  }

  initializeSqlIntegration() {
    // Track selected accounts for SQL integration to allow toggling selection of all accounts
    const formControlAccount = this.getFirstFormControl();
    if (formControlAccount) {
      formControlAccount.valueChanges.pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((accounts: string[]) => {
          this.accounts = accounts;
        })
      ).subscribe();
    }
  }

  getSelectTriggerLabel(options: any[]) {
    // Get label for first selected account
    if (this.accounts.length === 0) {
      return '';
    }

    const option = options.find(o => o.value === this.accounts[0]);
    if (option) {
      return option.label;
    } else {
      return '';
    }
  }

  toggleSelectAll(field: any) {
    // Toggle selection of all accounts
    if (this.accounts.filter(o => o !== 'toggle').length > 0) {
      this.accounts = [];
    } else {
      this.accounts = field.options.map(o => o.value);
    }

    const formControlAccount = this.getFirstFormControl();
    if (formControlAccount) {
      formControlAccount.setValue(this.accounts);
    }
  }
}
