import { FormControl } from '@angular/forms';

export class CustomValidators {
  static in(values: any[]) {
    return (c: FormControl) => values.includes(c.value) ? null : {in: {valid: false}};
  }
}
