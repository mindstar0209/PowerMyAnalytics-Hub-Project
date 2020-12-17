import {HttpClient} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {AngularFirestore, QueryFn} from '@angular/fire/firestore';
import {AuthService} from '@core/services/auth/auth.service';
import {BaseService} from '@core/services/base.service';
import {environment} from '@environments/environment';
import {OrganizationPipe} from '@shared/pipes/organization/organization.pipe';
import * as firebase from 'firebase/app';
import {Observable} from 'rxjs';
import {filter, first, map, switchMap} from 'rxjs/operators';
import {OrganizationDocument, OrganizationModel, OrganizationModelBillingDetails} from '../../../../../shared/types/organization';
import {UserRole} from '../../../../../shared/types/user';
import {ZohoCustomerTransaction, ZohoInvoice} from '../../../../../shared/interfaces/zoho-subscriptions.interface';
import {AngularFireStorage} from '@angular/fire/storage';

@Injectable({
  providedIn: 'root'
})
export class OrganizationsService extends BaseService {

  // readonly endpoint = environment.apiEndpoint + '/http-organizations';
  endpoint = environment.apiEndpoint + '/http-organizations'; // TODO BILLING: Make readonly

  constructor(private afs: AngularFirestore,
              private auth: AuthService,
              private organizationPipe: OrganizationPipe,
              private http: HttpClient,
              private storage: AngularFireStorage) {
    super();
  }

  ref(organizationId: string) {
    return this.afs.collection<OrganizationDocument>('organizations').doc(organizationId);
  }

  update(organizationId: string, data: any) {
    return this.ref(organizationId).update(data);
  }

  /**
   * Listen to a stream of user's organizations
   */
  get organizations$(): Observable<OrganizationModel[]> {
    return this.auth.user$.pipe(
      filter(user => Boolean(user)),
      switchMap(this.getByUser.bind(this))
    );
  }

  /**
   * Set the name of the current selected organization.
   * @param organizationId the id of the organization
   * @param name the desired name of the organization
   */
  setName(organizationId: string, name: string): Promise<void> {
    return this.ref(organizationId).update({name});
  }

  /**
   * Invite a new member to an existing organization
   * @param organizationId the id of the organization
   * @param email the email of the invitee
   * @param role the desired role of the invitee
   */
  inviteMember(organizationId: string, email: string, role: UserRole) {
    return this.http.post(`${this.endpoint}/${organizationId}/invite`, {
      email,
      role
    }).pipe(first()).toPromise() as Promise<unknown>;
  }

  /**
   * Get 3rd party billing URL
   * @param organizationId the id of the organization
   */
  getBillingUrl(organizationId: string): Promise<{ url: string }> {
    return this.http.get<{ url: string }>(`${this.endpoint}/${organizationId}/billing`).pipe(first()).toPromise();
  }

  /**
   * Get invoices from subscription provider
   * @param organizationId the id of the organization
   */
  getInvoices(organizationId: string): Promise<ZohoInvoice[]> {
    return this.http.get<ZohoInvoice[]>(`${this.endpoint}/${organizationId}/invoices`).pipe(first()).toPromise();
  }

  /**
   * Get transactions from customer
   * @param organizationId the id of the organization
   */
  getCustomerTransactions(organizationId: string): Promise<ZohoCustomerTransaction[]> {
    this.endpoint = 'http://localhost:5000/power-my-analytics/us-central1'; // TODO BILLING: remove
    const url = `${this.endpoint}/http-organizations/${organizationId}/transactions`;
    console.log('getCustomerTransactions:', url);

    return this.http.get<ZohoCustomerTransaction[]>(url).pipe(first()).toPromise();
  }

  /**
   * Get invoice url from subscription provider
   * @param organizationId the id of the organization
   * @param transactionId the id of the transaction
   * @param transactionType the id of the transaction
   */
  async getTransactionUrl(organizationId: string, transactionId: string, transactionType: string): Promise<string> {
    this.endpoint = 'http://localhost:5000/power-my-analytics/us-central1'; // TODO BILLING: remove
    const url = `${this.endpoint}/${organizationId}/transactions/${transactionId}/${transactionType}`;
    console.log('getTransactionUrl:', url);

    const {path} = await this.http.get<{ path: string }>(url).pipe(first()).toPromise();
    return this.storage.storage.ref(path).getDownloadURL();
  }

  /**
   * Get invoice url from subscription provider
   * @param organizationId the id of the organization
   * @param invoiceId the id of the invoice
   */
  async getInvoiceUrl(organizationId: string, invoiceId: string): Promise<string> {
    const {path} = await this.http.get<{ path: string }>(`${this.endpoint}/${organizationId}/invoices/${invoiceId}`).pipe(first()).toPromise();

    return this.storage.storage.ref(path).getDownloadURL();
  }

  /**
   * Remove a member from an organization
   * @param organizationId string
   * @param uid string
   */
  async removeMember(organizationId: string, uid: string) {
    return this.ref(organizationId).update({
      [`users.${uid}`]: firebase.firestore.FieldValue.delete()
    });
  }

  /**
   * Update organization connections
   */
  async removeConnection(organizationId: string, connectionId: string) {
    return this.ref(organizationId).update({
      [`connections.${connectionId}`]: firebase.firestore.FieldValue.delete()
    });
  }

  /**
   * Change member role
   * @param organizationId string
   * @param uid string
   * @param role UserRole
   */
  changeRole(organizationId: string, uid: string, role: UserRole) {
    return this.ref(organizationId).update({
      [`users.${uid}`]: role
    });
  }

  /**
   * Change billing type
   * @param organizationId string
   * @param billingCode string
   */
  changeBillingCode(organizationId: string, billingCode: string) {
    return this.ref(organizationId).update({
      [`billing.planCode`]: billingCode
    });
  }

  /**
   * Update Billing Information
   * @param organizationId string
   * @param details OrganizationModelBillingDetails
   */
  updateBillingDetails(organizationId: string, details: OrganizationModelBillingDetails) {
    return this.ref(organizationId).update({details});
  }

  /**
   * Get a stream of documents of user's organizations
   * @param user the user to be queried for
   */
  private getByUser(user: firebase.User) {
    return this.afs
      .collection<OrganizationDocument>('organizations', this.queryByUser(user))
      .valueChanges({idField: OrganizationsService.primaryKey}).pipe(
        map(this.transformAll.bind(this))
      );
  }

  /**
   * Transform an array of organizations documents to models
   * @param organizations a collection of organizations documents
   */
  private transformAll(organizations: OrganizationDocument[]): OrganizationModel[] {
    return organizations.map(this.organizationPipe.transform.bind(this.organizationPipe));
  }

  /**
   * Build a query to get only the organizations that the user is participated in
   * @param user the user to be queried for
   */
  private queryByUser(user): QueryFn {
    return ref => ref.where(`users.${user.uid}`, '>', '');
  }

  /**
   * Makes a request to cancel the subscription
   */
  cancelPlan(organizationId: string) {
    environment.apiEndpoint = 'http://localhost:5000/power-my-analytics/us-central1'; // TODO BILLING: remove
    const url = environment.apiEndpoint + `/subscriptions-cancel?organizationId=` + organizationId;
    return this.http.get<any>(url).pipe(first()).toPromise();
  }

  /**
   * Makes a request to toggle the paused state of the subscription
   */
  pauseTogglePlan(organizationId: string) {
    environment.apiEndpoint = 'http://localhost:5000/power-my-analytics/us-central1'; // TODO BILLING: remove
    const url = environment.apiEndpoint + '/subscriptions-pauseToggle?organizationId=' + organizationId;
    return this.http.get<any>(url).pipe(first()).toPromise();
  }

  /**
   * Makes a request to delete exiting payment method
   */
  removePaymentMethod(organizationId: string) {
    environment.apiEndpoint = 'http://localhost:5000/power-my-analytics/us-central1'; // TODO BILLING: remove
    const url = environment.apiEndpoint + '/subscriptions-removePaymentMethod?organizationId=' + organizationId;
    return this.http.get<any>(url).pipe(first()).toPromise();
  }

  /**
   * Makes a request to re-activate a cancelled subscription
   */
  reactivateSubscription(organizationId: string) {
    environment.apiEndpoint = 'http://localhost:5000/power-my-analytics/us-central1'; // TODO BILLING: remove
    const url = environment.apiEndpoint + '/subscriptions-reactivate?organizationId=' + organizationId;
    return this.http.get<any>(url).pipe(first()).toPromise();
  }

  /**
   * Modify an addon's quantity
   */
  modifyAddon(organizationId: string, addon: string, quantity: number) {
    return this.ref(organizationId).update({['billing.addons.' + addon]: quantity});
  }

  /**
   * Sets a tracker value
   */
  setTracker(organizationId: string, type: string, tracker: string, value: string) {
    return this.ref(organizationId).update({[`trackers.${type}.${tracker}`]: value});
  }

  /**
   * Sets the billing users
   */
  updateBillingUsers(organizationId: string, usersBillingIds: string[]) {
    return this.ref(organizationId).update({'billing.users': usersBillingIds});
  }
}
