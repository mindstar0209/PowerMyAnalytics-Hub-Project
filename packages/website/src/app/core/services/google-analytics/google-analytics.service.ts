import {HttpClient} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {BaseService} from '@core/services/base.service';
import {first, map} from 'rxjs/operators';
import {GAAccount, GADataSource, GAProfile} from '@pma/shared/interfaces/google-analytics.interface';
import {environment} from '../../../../environments/environment';
import {GoogleAnalyticsImportDocument, GoogleAnalyticsImportModel} from '@pma/shared/types/import';
import {AngularFirestore, DocumentReference} from '@angular/fire/firestore';
import {AccountsService} from '@core/services/accounts/accounts.service';
import {OrganizationsService} from '@core/services/organizations/organizations.service';
import {Observable} from 'rxjs';
import {GAImportPipe} from '@shared/pipes/ga-import/ga-import.pipe';
import {DocumentChangeAction} from '@angular/fire/firestore/interfaces';
import {OrganizationDocument} from '@pma/shared/types/organization';
import {toShortISO} from '@pma/shared/utils/date/date';
import firebase from 'firebase/app';

@Injectable({
  providedIn: 'root',
})
export class GoogleAnalyticsService extends BaseService {
  endpoint = environment.apiEndpoint + '/importer-accounts/';

  constructor(
    private http: HttpClient,
    private afs: AngularFirestore,
    private gaImportPipe: GAImportPipe,
    private accountsService: AccountsService,
    private organizationsService: OrganizationsService
  ) {
    super();
  }

  ref(importId: string) {
    return this.afs.collection<OrganizationDocument>('gaImports').doc(importId);
  }

  /**
   * Get GA Accounts for a specific account in an organization
   */
  getAccounts(organizationId: string, accountId: string): Promise<GAAccount[]> {
    const url = this.endpoint + `?organizationId=${organizationId}&accountId=${accountId}`;
    return this.http.get(url).pipe(first()).toPromise() as Promise<GAAccount[]>;
  }

  /**
   * Get GA Data Sources for a specific GA Account for an account in an organization
   */
  getDataSources(
    organizationId: string,
    accountId: string,
    gaAccountId: string,
    gaWebPropertyId: string
  ): Promise<GADataSource[]> {
    const url =
      this.endpoint +
      `data-sources?organizationId=${organizationId}&accountId=${accountId}&gaAccountId=${gaAccountId}&gaWebPropertyId=${gaWebPropertyId}`;
    return this.http.get(url).pipe(first()).toPromise() as Promise<GADataSource[]>;
  }

  /**
   * Get GA Profiles for a specific GA Account for an account in an organization
   */
  getProfiles(
    organizationId: string,
    accountId: string,
    gaAccountId: string,
    gaWebPropertyId: string
  ): Promise<GAProfile[]> {
    const url =
      this.endpoint +
      `profiles?organizationId=${organizationId}&accountId=${accountId}&gaAccountId=${gaAccountId}&gaWebPropertyId=${gaWebPropertyId}`;
    return this.http.get(url).pipe(first()).toPromise() as Promise<GAProfile[]>;
  }

  /**
   * Create ga import
   */
  create(organizationId: string, gaImport: Partial<GoogleAnalyticsImportModel>): Promise<DocumentReference> {
    return this.afs.collection('gaImports').add({
      ...gaImport,
      account: this.accountsService.ref(gaImport.account).ref,
      organization: this.organizationsService.ref(organizationId).ref,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
  }

  /**
   * Update ga import
   */
  update(importId: string, gaImport: Partial<GoogleAnalyticsImportModel>): Promise<void> {
    return this.afs
      .collection('gaImports')
      .doc(importId)
      .update({
        ...gaImport,
        account: this.accountsService.ref(gaImport.account).ref,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      });
  }

  /**
   * List imports by organization ID
   */
  listImports(organizationId: string): Observable<GoogleAnalyticsImportModel[]> {
    const organizationRef = this.organizationsService.ref(organizationId).ref;
    return this.afs
      .collection('gaImports', ref => ref.where(`organization`, '==', organizationRef))
      .snapshotChanges()
      .pipe(
        map((imports: DocumentChangeAction<GoogleAnalyticsImportDocument>[]) =>
          imports.map(im => {
            const data = im.payload.doc.data();
            const id = im.payload.doc.id;
            return this.gaImportPipe.transform(data, id);
          })
        )
      );
  }

  /**
   * Remove an import
   */
  removeImport(importId: string): Promise<void> {
    const importRef = this.ref(importId);

    return importRef.delete();
  }

  /**
   * Backfill an import
   */
  backfillImport(importId: string, start: Date, end: Date) {
    const path = `/http-gaImports/backfill?importId=${importId}&start=${toShortISO(start)}&end=${toShortISO(end)}`;
    return this.http
      .get(environment.apiEndpoint + path)
      .pipe(first())
      .toPromise();
  }
}
