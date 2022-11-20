import {FormControl} from '@angular/forms';

export class CustomValidators {
  static in(values: any[]) {
    return (c: FormControl) => (values.indexOf(c.value) > -1 ? null : {in: {valid: false}});
  }
}
