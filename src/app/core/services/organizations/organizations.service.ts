import { Injectable } from '@angular/core';
import { AngularFireAuth } from '@angular/fire/auth';
import { AngularFirestore, QueryFn } from '@angular/fire/firestore';
import { AuthService } from '@core/services/auth/auth.service';
import { BaseService } from '@core/services/base.service';
import { OrganizationPipe } from '@shared/pipes/organization/organization.pipe';
import { User } from 'firebase';
import { Observable, of } from 'rxjs';
import { filter, map, switchMap } from 'rxjs/operators';
import { OrganizationDocument } from '../../../../../shared/documents/organization.document';
import { OrganizationModel } from '../../../../../shared/models/organization.model';

@Injectable({
  providedIn: 'root'
})
export class OrganizationsService extends BaseService {

  constructor(private afs: AngularFirestore,
              private auth: AuthService,
              private organizationPipe: OrganizationPipe) {
    super();
  }

  /**
   * Listen to a stream of user's organizations
   */
  get organizations$(): Observable<OrganizationModel[]> {
    return this.auth.user$.pipe(
      filter(user => Boolean(user)),
      switchMap(this.getByUser.bind(this)),
      map(this.transformAll.bind(this))
    );
  }

  /**
   * Set the name of the current selected organization.
   * @param organizationId
   * @param name
   */
  setName(organizationId: string, name: string): Promise<void> {
    return this.afs.collection('organizations').doc(organizationId).update({ name });
  }

  /**
   * Get a stream of documents of user's organizations
   * @param user
   */
  private getByUser(user: User) {
    return this.afs
      .collection<OrganizationDocument>('organizations', this.queryByUser(user))
      .valueChanges({idField: OrganizationsService.primaryKey});
  }

  /**
   * Transform an array of organizations documents to models
   * @param organizations
   */
  private transformAll(organizations: OrganizationDocument[]): OrganizationModel[] {
    return organizations.map(this.organizationPipe.transform);
  }

  /**
   * Build a query to get only the organizations that the user is participated in
   * @param user
   */
  private queryByUser(user): QueryFn {
    return ref => ref.where(`users.${user.uid}`, '>', '')
  }
}
