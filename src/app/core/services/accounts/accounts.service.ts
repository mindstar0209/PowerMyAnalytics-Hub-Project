import {Injectable} from '@angular/core';
import {BaseService} from '@core/services/base.service';
import * as firebase from 'firebase/app';

@Injectable({
  providedIn: 'root'
})
export class AccountsService extends BaseService {

  private static collection = firebase.firestore().collection('accounts');

  static ref(accountId: string) {
    return AccountsService.collection.doc(accountId);
  }

}
