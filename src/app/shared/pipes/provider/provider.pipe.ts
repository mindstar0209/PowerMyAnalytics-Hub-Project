import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'provider'
})
export class ProviderPipe implements PipeTransform {

  transform(value: any, ...args: any[]): any {
    return null;
  }

}
