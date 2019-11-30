import {Pipe, PipeTransform} from '@angular/core';
import {DocumentPipe} from '@shared/pipes/document/document.pipe';
import {ProviderAccountClientDocument, ProviderAccountModel} from '../../../../../shared/types/account';

@Pipe({
  name: 'account'
})
export class AccountPipe extends DocumentPipe<ProviderAccountClientDocument, ProviderAccountModel> implements PipeTransform {
  transform(doc: ProviderAccountClientDocument, ...args: any[]): ProviderAccountModel {
    delete doc.token;
    delete doc.organizations;
    return super.transform(doc);
  }
}
