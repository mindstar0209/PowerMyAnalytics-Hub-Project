import { Injectable } from '@angular/core';
import { AngularFirestore, QueryFn } from '@angular/fire/firestore';
import { AuthService } from '@core/services/auth/auth.service';
import { BaseService } from '@core/services/base.service';
import { OrganizationPipe } from '@shared/pipes/organization/organization.pipe';
import { User } from 'firebase/app';
import { Observable } from 'rxjs';
import { filter, map, switchMap } from 'rxjs/operators';
import { OrganizationDocument } from '../../../../../shared/documents/organization.document';
import { OrganizationModel } from '../../../../../shared/models/organization.model';
import {HttpClient} from '@angular/common/http';
import {Connector} from '../../../../../shared/interfaces/connector.interface';

@Injectable({
  providedIn: 'root'
})
export class ConnectorsService extends BaseService {
  constructor(private http: HttpClient) {
    super();
  }

  list(): Observable<Connector[]> {
    return <Observable<Connector[]>>this.http.get("https://us-central1-pma-auth-dev.cloudfunctions.net/http-connectors/"); // TODO config
  }
}
