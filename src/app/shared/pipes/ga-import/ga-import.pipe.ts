import {Pipe, PipeTransform} from '@angular/core';
import {DocumentPipe} from '@shared/pipes/document/document.pipe';
import {GoogleAnalyticsImportDocument, GoogleAnalyticsImportModel} from '../../../../../shared/types/import';

@Pipe({
  name: 'ga-import'
})
export class GAImportPipe extends DocumentPipe<GoogleAnalyticsImportDocument, GoogleAnalyticsImportModel> implements PipeTransform {
  transform(doc: GoogleAnalyticsImportDocument, docId: string): GoogleAnalyticsImportModel {
    const newDoc = super.transform(doc);
    newDoc.id = docId;
    newDoc.account = doc.account.id;
    newDoc.organization = doc.organization.id;
    return newDoc;
  }
}
