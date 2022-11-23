import {HttpClient} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {Observable} from 'rxjs';
import {first, map} from 'rxjs/operators';
import {AngularFirestore} from '@angular/fire/compat/firestore';
import {DocumentChangeAction} from '@angular/fire/compat/firestore/interfaces';
import {BaseService} from '@core/services/base.service';
import {SheetPipe} from '@shared/pipes/sheet/sheet.pipe';
import {SheetDocument, SheetModel} from '@pma/shared/types/sheets';
import {PublicUserData} from '@pma/shared/types/user';
import {environment} from '../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class SheetsService extends BaseService {
  readonly endpoint = environment.apiEndpoint + '/http-sheets';

  constructor(private http: HttpClient, private afs: AngularFirestore, private sheetPipe: SheetPipe) {
    super();
  }

  /**
   * Get list of sheets for given organization
   */
  getSheetsList(organizationId: string, userData: PublicUserData[]): Observable<SheetModel[]> {
    const organizationRef = this.afs.collection('organizations').doc(organizationId).ref;

    return this.afs
      .collection('sheets', ref => {
        let q: any = ref;
        q = q.where('organizations', 'array-contains', organizationRef);
        q = q.where('status', '==', 'active');
        return q;
      })
      .snapshotChanges()
      .pipe(
        map((sheets: DocumentChangeAction<SheetDocument>[]) =>
          sheets.map(s => {
            const data = s.payload.doc.data();
            const id = s.payload.doc.id;
            return this.sheetPipe.transform(data, id, userData);
          })
        )
      );
  }

  /**
   * Delete scheduled refresh for the spreadsheet
   */
  deleteScheduledRefresh(organizationId: string, spreadsheetId: string) {
    const body = {
      platform: 'sheets',
      refreshTriggerId: '',
      refreshSchedule: '',
      refreshTimezone: '',
      refreshApiKey: '',
    };

    const url = this.endpoint + '/' + spreadsheetId + '/trigger?organizationId=' + organizationId;
    return this.http.post(url, body).pipe(first()).toPromise() as Promise<unknown>;
  }
}
