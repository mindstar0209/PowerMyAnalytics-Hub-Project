import { Pipe, PipeTransform } from '@angular/core';
import { DocumentPipe } from '@shared/pipes/document/document.pipe';
import { NotificationDocument } from '../../../../../shared/documents/notification.document';
import { NotificationAction, NotificationType } from '../../../../../shared/interfaces/notification.interface';
import { NotificationModel } from '../../../../../shared/models/notification.model';

@Pipe({
  name: 'notification'
})
export class NotificationPipe extends DocumentPipe<NotificationDocument, NotificationModel> implements PipeTransform {

  /**
   * TODO docs
   * @param doc
   */
  transform(doc: NotificationDocument): NotificationModel {
    delete doc.organization;
    delete doc.user;
    delete doc.to;

    const transformed = super.transform(doc);

    transformed.actions = {
      [NotificationType.Invitation]: [
        {value: NotificationAction.Decline},
        {value: NotificationAction.Accept, primary: true},
      ],
    }[doc.type];

    return transformed;
  }
}
