import {HttpClient} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {environment} from '@environments/environment';
import {Observable, combineLatest, of} from 'rxjs';
import {first, map, switchMap } from 'rxjs/operators';
import {AngularFirestore, DocumentReference} from '@angular/fire/firestore';
import {DocumentChangeAction} from '@angular/fire/firestore/interfaces';
import {BaseService} from '@core/services/base.service';

import {SheetPipe} from '@shared/pipes/sheet/sheet.pipe';
import {SheetModel, SheetDocument} from '../../../../../shared/types/sheets';
import {UserPipe} from '@shared/pipes/auth/user.pipe';
import {UserModel, UserDocument} from '../../../../../shared/types/user';
import {orderBy, uniq} from 'lodash'; // Order by client-side

@Injectable({
  providedIn: 'root'
})
export class SheetsService extends BaseService {
  endpoint = environment.apiEndpoint + '/http-sheets/';

  constructor(private http: HttpClient,
              private afs: AngularFirestore,
              private sheetPipe: SheetPipe,
              private userPipe: UserPipe) {
    super();
  }

  /**
   * Get list of sheets for given platform and organization
   */
  getSheetsList(organizationId: string, user: UserModel): Observable<SheetModel[]> {
    return this.afs.collection('sheets', ref => {
        let q: any = ref;
        q = q.where(`platform`, '==', 'sheets');
        q = q.where(`organizations`, 'array-contains', organizationId);
        return q;
      })
      .snapshotChanges()
      .pipe(
        map((sheets: DocumentChangeAction<SheetDocument>[]) => sheets.map(s => {
            const data = s.payload.doc.data();
            const id = s.payload.doc.id;
            return this.sheetPipe.transform(data, id, user);
        }))
      );
  }

  getSheetsListTest(organizationId: string, user: UserModel): Observable<SheetModel[]> {
    // Try to get name of sheet owner (first user in 'users' array)

    return this.afs.collection<SheetDocument>('sheets', ref => {
        let q: any = ref;
        q = q.where(`platform`, '==', 'sheets');
        q = q.where(`organizations`, 'array-contains', organizationId);
        return q;
      })
      .snapshotChanges()
      .pipe(
        map((sheets: DocumentChangeAction<SheetDocument>[]) => sheets.map(s => {
          const data = s.payload.doc.data();
          const id = s.payload.doc.id;
          return this.sheetPipe.transform(data, id, user);
        })),
        switchMap( (sheets:SheetModel[]) => {
          // Get first user of each sheet
          const userIds = uniq(sheets.map(s => s.users[0]))
          console.log('All sheet users:', userIds);

          return combineLatest([
            of(sheets),
            userIds.map(userId =>
              this.afs.collection<UserDocument>('users').doc(userId).valueChanges()
              .pipe(
                map((user: UserDocument) => { return {'userId': userId, 'displayName': user.displayName}; })
              )
            )])
        }),
        map(([sheets, users]) => {
          console.log('Sheets:', sheets);
          console.log('Users:', users);

          return sheets.map(sheet => {
            return {
              ...sheet,
              owner: 'Owner name' //users.findIndex(u => u.userId === sheet.users[0]).displayName
            }
          })
        })
      );
  }

  /**
   * Get list of sheets for an organization
   */
  getSheetsListIndirect(organizationId: string): Promise<SheetModel[]> {
    const url = this.endpoint + `?organizationId=${organizationId}`;
    return this.http.get(url).pipe(first()).toPromise() as Promise<SheetModel[]>;
  }
}
