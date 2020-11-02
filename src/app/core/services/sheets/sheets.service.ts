import {HttpClient} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {Observable} from 'rxjs';
import {map} from 'rxjs/operators';
import {AngularFirestore, DocumentReference} from '@angular/fire/firestore';
import {DocumentChangeAction} from '@angular/fire/firestore/interfaces';
import {BaseService} from '@core/services/base.service';
import {SheetPipe} from '@shared/pipes/sheet/sheet.pipe';
import {SheetModel, SheetDocument} from '../../../../../shared/types/sheets';
import {UserDocument, PublicUserData} from '../../../../../shared/types/user';

@Injectable({
  providedIn: 'root'
})
export class SheetsService extends BaseService {
  constructor(private http: HttpClient,
              private afs: AngularFirestore,
              private sheetPipe: SheetPipe) {
    super();
  }

  /**
   * Get list of sheets for given organization
   */
  getSheetsList(organizationId: string, userData: PublicUserData[]): Observable<SheetModel[]> {
    const organizationRef = this.afs.collection('organizations').doc(organizationId).ref;

    return this.afs.collection('sheets', ref => {
      let q: any = ref;
      q = q.where(`organizations`, 'array-contains', organizationRef);
      return q;
    })
    .snapshotChanges()
    .pipe(
      map((sheets: DocumentChangeAction<SheetDocument>[]) => sheets.map(s => {
        const data = s.payload.doc.data();
        const id = s.payload.doc.id;
        return this.sheetPipe.transform(data, id, userData);
      }))
    );
  }
}
