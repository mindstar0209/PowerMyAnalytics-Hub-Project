import {Injectable} from '@angular/core';
import {Observable, of} from 'rxjs';
import {first, map} from 'rxjs/operators';
import {AngularFirestore, DocumentReference} from '@angular/fire/compat/firestore';
import {DocumentChangeAction} from '@angular/fire/compat/firestore/interfaces';
import {BaseService} from '@core/services/base.service';
import {ExportPipe} from '@shared/pipes/export/export.pipe';
import {ExportDestination, ExportDocument, ExportModel, ExportStatus} from '@pma/shared/types/exports';
import {HttpClient} from '@angular/common/http';
import {OrganizationsService} from '../organizations/organizations.service';
import {AccountsService} from '../accounts/accounts.service';
import {ReportsService} from '../reports/reports.service';
import {environment} from 'src/environments/environment';
import {ConnectorsProviderPipe} from '@shared/pipes/connectors-provider/connectors-provider.pipe';
import {ConnectorProviderModel} from '@pma/shared/types/connector-provider';
import {serverTimestamp} from '@angular/fire/firestore';

@Injectable({
  providedIn: 'root',
})
export class ExportsService extends BaseService {
  dbPathExports = 'exports';
  endpoint = environment.apiEndpoint + '/http-connectors';

  constructor(
    private afs: AngularFirestore,
    private http: HttpClient,
    private organizationsService: OrganizationsService,
    private accountsService: AccountsService,
    private reportsService: ReportsService,
    private exportPipe: ExportPipe,
    private transformer: ConnectorsProviderPipe
  ) {
    super();
  }

  ref(id: string) {
    return this.afs.collection<ExportDocument>(this.dbPathExports).doc(id);
  }

  getExportsList(organizationId: string): Observable<ExportModel[]> {
    // Get reports for the organization
    const organizationRef = this.afs.collection('organizations').doc(organizationId).ref;

    return this.afs
      .collection(this.dbPathExports, ref => {
        let q: any = ref;
        q = q.where('organization', '==', organizationRef);
        return q;
      })
      .snapshotChanges()
      .pipe(
        map((destinations: DocumentChangeAction<ExportDocument>[]) =>
          destinations.map(s => {
            const data = s.payload.doc.data();
            const id = s.payload.doc.id;
            return this.exportPipe.transform(data, id);
          })
        )
      );
  }

  listDestinations(): Observable<ExportDestination[]> {
    return this.http.get(environment.apiEndpoint + '/http-destinations') as Observable<ExportDestination[]>;
  }

  listDestinationsMock(): Observable<ConnectorProviderModel[]> {
    const destinations: ConnectorProviderModel[] = [
      {
        type: 'google_bigquery',
        provider: 'google',
        title: 'BigQuery',
        color: {base: '#4285F4', contrast: 'white', iconColors: ['#4285F4', '#DB4437', '#F4B400', '#0F9D58']},
        logoName: 'google/google',
        logoPath: 'assets/images/providers/google/google',
      } as any as ConnectorProviderModel,
      {
        type: 'ftp',
        provider: 'ftp',
        title: 'FTP',
        color: {base: '#4285F4', contrast: 'white', iconColors: ['#4285F4', '#DB4437', '#F4B400', '#0F9D58']},
        logoName: 'ftp/ftp',
        logoPath: 'assets/images/providers/ftp/ftp',
      } as any as ConnectorProviderModel,
      {
        type: 'mysql',
        provider: 'mysql',
        title: 'MySQL',
        color: {base: '#4285F4', contrast: 'white', iconColors: ['#4285F4', '#DB4437', '#F4B400', '#0F9D58']},
        logoName: 'mysql/mysql',
        logoPath: 'assets/images/providers/mysql/mysql',
      } as any as ConnectorProviderModel,
    ];

    return of(destinations);
  }

  private destinationEndpoint(type: string) {
    // return `destinations-${type.replace('_', '-')}`;
    return `destinations-${type}`;
  }

  getConfig(type: string, organizationId: string, accountId: string) {
    const path = `/${this.destinationEndpoint(type)}-config/?organizationId=${organizationId}&accountId=${accountId}`;
    return this.http
      .get(environment.apiEndpoint + path)
      .pipe(first())
      .toPromise();
  }

  getConfigMock(type: string, organizationId: string, accountId: string) {
    if (type === 'ftp') {
      return [
        {
          type: 'TEXTINPUT',
          name: 'path',
          displayName: 'Directory Path (mock)',
          helpText: 'Where do you want your files saved?',
        },
      ];
    } else if (type === 'google_bigquery') {
      return [
        {
          type: 'SELECT_SINGLE',
          name: 'dataset',
          displayName: 'Dataset',
          helpText: 'Select the dataset',
          options: [
            {label: 'Dataset1', value: 'Dataset1'},
            {label: 'Dataset2', value: 'Dataset2'},
          ],
          optional: false,
        },
        {
          type: 'TEXTINPUT',
          name: 'table',
          displayName: 'Table Name',
          helpText: 'Provide the name of the destination table',
          optional: false,
        },
      ];
    } else if (type === 'mysql') {
      return [
        {
          type: 'TEXTINPUT',
          name: 'database',
          displayName: 'Database Name (mock)',
          helpText: 'Provide the name of the database',
        },
      ];
    }
  }

  addExport(organizationId: string, theExport: Partial<ExportModel>): Promise<DocumentReference> {
    return this.afs.collection(this.dbPathExports).add({
      ...theExport,
      organization: this.organizationsService.ref(organizationId).ref,
      destinationAccount: this.accountsService.ref(theExport.destinationAccount).ref,
      report:
        theExport.reportOrGroup === 'report'
          ? this.reportsService.ref(theExport.report).ref
          : this.reportsService.refGroup(theExport.report).ref,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  updateExport(id: string, theExport: Partial<ExportModel>): Promise<void> {
    return this.afs
      .collection(this.dbPathExports)
      .doc(id)
      .update({
        ...theExport,
        destinationAccount: this.accountsService.ref(theExport.destinationAccount).ref,
        report:
          theExport.reportOrGroup === 'report'
            ? this.reportsService.ref(theExport.report).ref
            : this.reportsService.refGroup(theExport.report).ref,
        updatedAt: serverTimestamp(),
      });
  }

  updateExportStatus(id: string, status: ExportStatus): Promise<void> {
    return this.ref(id).update({status});
  }
  updateExportRunningFlag(id: string, isRunning: boolean): Promise<void> {
    return this.ref(id).update({isRunning});
  }
  updateExportReportsDeleted(id: string): Promise<void> {
    return this.ref(id).update({status: 'error', statusMessage: 'The exported report(s) were deleted'});
  }

  deleteExport(id: string): Promise<void> {
    return this.ref(id).delete();
  }

  async runExportTask(id: string): Promise<void> {
    const path = `/http-exports/export-run/${id}`;
    const result: any = await this.http
      .post(environment.apiEndpoint + path, {})
      .pipe(first())
      .toPromise();
    console.log('runExportTask:', result);
    return;
  }
}
