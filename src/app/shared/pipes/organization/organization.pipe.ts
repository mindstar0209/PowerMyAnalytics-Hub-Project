import { Pipe, PipeTransform } from '@angular/core';
import { OrganizationDocument } from '../../../../../shared/documents/organization.document';
import { WithId } from '../../../../../shared/interfaces/with-id';
import { OrganizationModel } from '../../../../../shared/models/organization.model';

@Pipe({
  name: 'organization'
})
export class OrganizationPipe implements PipeTransform {

  transform(doc: WithId<OrganizationDocument>, ...args: any[]): OrganizationModel {

    return {
      id: doc.id,
      name: doc.name,
      zoho: doc.zoho ? {
        customerId: doc.zoho.customerId,
        subscriptionId: doc.zoho.subscriptionId,
        lastBilling: doc.zoho.lastBilling ? {
          amount: doc.zoho.lastBilling.amount,
          date: doc.zoho.lastBilling.date.toDate()
        } : null,
        nextBilling: doc.zoho.nextBilling ? {
          amount: doc.zoho.nextBilling.amount,
          date: doc.zoho.nextBilling.date.toDate()
        } : null
      } : null,
      users: doc.users,
      usersData: doc.usersData,
      createdAt: doc.createdAt.toDate(),
      updatedAt: doc.updatedAt.toDate(),
    };
  }

}
