import {Pipe, PipeTransform} from '@angular/core';
import {DocumentPipe} from '@shared/pipes/document/document.pipe';
import {WithId} from '../../../../../shared/interfaces/with-id';
import {OrganizationDocument, OrganizationModel} from '../../../../../shared/types/organization';

@Pipe({
  name: 'organization'
})
export class OrganizationPipe extends DocumentPipe<OrganizationDocument, OrganizationModel> implements PipeTransform {
  transform(doc: WithId<OrganizationDocument>, ...args: any[]): OrganizationModel {
    doc.connections.forEach(connection => {
      delete connection.ref;
    });
    return super.transform(doc);
  }
}
