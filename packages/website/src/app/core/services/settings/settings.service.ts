import {Injectable} from '@angular/core';
import {BaseService} from '@core/services/base.service';
import {AngularFirestore} from '@angular/fire/compat/firestore';

@Injectable({
  providedIn: 'root',
})
export class SettingsService extends BaseService {
  dbPathUser = 'users';
  dbPathOrganization = 'organizations';
  dbPathSettings = 'settings.';

  constructor(private afs: AngularFirestore) {
    super();
  }

  updateSettingUser(userId: string, settingKey: string, settingValue: string | boolean) {
    return this.afs
      .collection(this.dbPathUser)
      .doc(userId)
      .update({[this.dbPathSettings + settingKey]: settingValue});
  }

  updateSettingOrganization(organizationId: string, settingKey: string, settingValue: string | boolean) {
    return this.afs
      .collection(this.dbPathOrganization)
      .doc(organizationId)
      .update({[this.dbPathSettings + settingKey]: settingValue});
  }
}
