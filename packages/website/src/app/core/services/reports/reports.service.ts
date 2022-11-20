import {Injectable} from '@angular/core';
import {Observable} from 'rxjs';
import {map} from 'rxjs/operators';
import {AngularFirestore, DocumentReference, CollectionReference} from '@angular/fire/compat/firestore';
import {DocumentChangeAction} from '@angular/fire/compat/firestore/interfaces';
import {BaseService} from '@core/services/base.service';
import {ReportPipe} from '@shared/pipes/report/report.pipe';
import {
  Report,
  ReportDocument,
  ReportGroupDocument,
  ReportGroupModel,
  ReportDefinitionModel,
  ReportDateRange,
  ReportExecution,
} from '@pma/shared/types/reports';
import {PublicUserData} from '@pma/shared/types/user';
import {serverTimestamp} from '@angular/fire/firestore';
import {OrganizationsService} from '../organizations/organizations.service';
import {omit} from 'lodash';
import {TemplateDataExplorer} from '@pma/shared/types/template';

@Injectable({
  providedIn: 'root',
})
export class ReportsService extends BaseService {
  dbPathReports = 'reports';
  dbPathReportGroups = 'reportGroups';

  constructor(
    private afs: AngularFirestore,
    private organizationsService: OrganizationsService,
    private reportPipe: ReportPipe
  ) {
    super();
  }

  ref(id: string) {
    return this.afs.collection<ReportDocument>(this.dbPathReports).doc(id);
  }

  refGroup(id: string) {
    return this.afs.collection<ReportGroupDocument>(this.dbPathReportGroups).doc(id);
  }

  // Reports

  getReportsList(organizationId: string, userData: PublicUserData[]): Observable<ReportDefinitionModel[]> {
    // Get reports for the organization
    const organizationRef = this.afs.collection('organizations').doc(organizationId).ref;

    return this.afs
      .collection(this.dbPathReports, ref => {
        let q: any = ref;
        q = q.where('organization', '==', organizationRef);
        return q;
      })
      .snapshotChanges()
      .pipe(
        map((reports: DocumentChangeAction<ReportDocument>[]) =>
          reports.map(s => {
            const data = s.payload.doc.data();
            const id = s.payload.doc.id;
            return this.reportPipe.transform(data, id, userData);
          })
        )
      );
  }

  createReportDefinition(organizationId: string, report: Report): Promise<DocumentReference> {
    return this.afs.collection(this.dbPathReports).add({
      ...report,
      organization: this.organizationsService.ref(organizationId).ref,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  updateReportDefinition(id: string, report: Report): Promise<void> {
    return this.afs
      .collection(this.dbPathReports)
      .doc(id)
      .update({
        ...report,
        updatedAt: serverTimestamp(),
      });
  }

  updateReportDateRange(id: string, reportDateRange: ReportDateRange): Promise<void> {
    return this.ref(id).update({dateRange: reportDateRange});
  }

  logReportExecution(
    id: string,
    source: string,
    executionId: string,
    exportId: string,
    message: string,
    isError: boolean
  ): Promise<void> {
    const logEntry = {
      date: new Date(),
      executionSource: source,
      executionId,
      exportId,
      message,
      isError,
    } as ReportExecution;

    return Promise.resolve(); // this.ref(id).update({logs: firebase.firestore.FieldValue.arrayUnion(logEntry)}); // TODO
  }

  deleteReportDefinition(id: string): Promise<void> {
    return this.ref(id).delete();
  }

  assignReportGroup(id: string, groupId: string): Promise<void> {
    return this.ref(id).update({groupId});
  }

  // Report groups

  getReportGroupsList(organizationId: string): Observable<ReportGroupModel[]> {
    // Get reports groups for the organization
    const organizationRef = this.afs.collection('organizations').doc(organizationId).ref;

    return this.afs
      .collection(this.dbPathReportGroups, ref => {
        let q: any = ref;
        q = q.where('organization', '==', organizationRef);
        return q;
      })
      .snapshotChanges()
      .pipe(
        map((reportGroups: DocumentChangeAction<ReportGroupDocument>[]) =>
          reportGroups.map(s => {
            const data = s.payload.doc.data();
            const id = s.payload.doc.id;
            return {...omit(data, 'organization'), id} as ReportGroupModel;
          })
        )
      );
  }

  createReportGroup(organizationId: string, groupName: string): Promise<DocumentReference> {
    return this.afs.collection(this.dbPathReportGroups).add({
      groupName,
      organization: this.organizationsService.ref(organizationId).ref,
    });
  }

  deleteReportGroup(groupId: string): Promise<void> {
    return this.refGroup(groupId).delete();
  }

  renameReportGroup(groupId: string, groupName: string): Promise<void> {
    return this.refGroup(groupId).update({groupName});
  }

  // Report templates

  get templatesDataExplorer$(): Observable<TemplateDataExplorer[]> {
    return this.afs
      .collection<TemplateDataExplorer>('templatesDataExplorer', (ref: CollectionReference) => ref)
      .valueChanges({idField: 'id'});
  }
}
