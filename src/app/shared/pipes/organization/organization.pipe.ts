import {Pipe, PipeTransform} from '@angular/core';
import {OrganizationDocument} from '../../../../../shared/documents/organization.document';
import {WithId} from '../../../../../shared/interfaces/with-id';
import {OrganizationModel} from '../../../../../shared/models/organization.model';
import {DocumentPipe} from '@shared/pipes/document/document.pipe';

@Pipe({
  name: 'organization'
})
export class OrganizationPipe extends DocumentPipe<OrganizationDocument, OrganizationModel> implements PipeTransform {
  transform(doc: WithId<OrganizationDocument>, ...args: any[]): OrganizationModel {
    return super.transform(doc);
  }
}
