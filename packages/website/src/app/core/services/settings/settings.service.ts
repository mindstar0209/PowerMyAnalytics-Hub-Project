import {Injectable} from '@angular/core';
import {BaseService} from '@core/services/base.service';
import {AngularFirestore} from '@angular/fire/firestore';

@Injectable({
  providedIn: 'root'
})
export class SettingsService extends BaseService {
  dbPath = 'users';
  dbPathSettings = 'settings.';

  constructor(private afs: AngularFirestore) {
    super();
  }

  updateSetting(userId: string, settingKey: string, settingValue: string | boolean) {
    return this.afs.collection(this.dbPath).doc(userId).update({[this.dbPathSettings + settingKey]: settingValue});
  }
}
