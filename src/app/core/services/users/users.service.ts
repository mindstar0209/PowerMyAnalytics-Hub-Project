import {environment} from '@environments/environment';
import {HttpClient} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {first} from 'rxjs/operators';
import {AngularFirestore, DocumentReference} from '@angular/fire/firestore';
import {BaseService} from '@core/services/base.service';
import { OrganizationModel } from '@sharedRoot/types/organization';

@Injectable({
  providedIn: 'root'
})
export class UsersService extends BaseService {
  constructor(private http: HttpClient,
              private afs: AngularFirestore) {
    super();
  }

  async updateIsBilling(organization: OrganizationModel, uid: string, isBilling: boolean, usersBilling: string[]) {
    // Update the user in Firestore

    console.log('updateIsBilling:', organization, uid, isBilling, usersBilling);

    /*
    await this.afs.collection('users').doc(uid).update({
      isBilling: isBilling
    });
    */

    // Update Zoho customer contacts and subscription

    const json = {
      users: usersBilling,
      customerId: organization.billing.customerId,
      subscriptionId: organization.billing.subscriptionId,
    };

    //const path = environment.apiEndpoint + `/subscriptions-subscriptionContacts?organizationId=` + organization.organizationId;
    const path = 'http://localhost:5000/power-my-analytics/us-central1' + `/subscriptions-subscriptionContacts?organizationId=` + organization.id;
    console.log('subscriptionContacts request:', path, json);
    return this.http.post<any>(path, json).pipe(first()).toPromise();
  }
}
