import {Component, Input, OnInit} from '@angular/core';
import {ConfigItem} from '../../../../../shared/types/connector';
import {FormControl, FormGroup, Validators} from '@angular/forms';

@Component({
  selector: 'app-config-form',
  templateUrl: './config-form.component.html',
  styleUrls: ['./config-form.component.scss']
})
export class ConfigFormComponent implements OnInit {

  @Input() fields: ConfigItem[];
  @Input() form: FormGroup;

  constructor() { }

  ngOnInit() {
    this.fields.forEach(field => {
      this.form.registerControl(field.name, new FormControl(null, [Validators.required, this.noWhitespaceValidator]));
    });
  }

  public noWhitespaceValidator(control: FormControl) {
    const value = control.value || '';
    const isWhitespace = value.trim().length !== value.length;
    return isWhitespace ? { 'whitespace': true } : null;
  }

}
