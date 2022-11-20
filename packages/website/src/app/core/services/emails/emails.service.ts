import {Injectable} from '@angular/core';
import {BaseService} from '@core/services/base.service';
import {first} from 'rxjs/operators';
import {AngularFireDatabase} from '@angular/fire/compat/database';
import {HttpClient} from '@angular/common/http';
import {environment} from '../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class EmailsAdminService extends BaseService {
  readonly endpoint = environment.apiEndpoint + '/http-emails';
  dbPath = 'emails';

  constructor(private db: AngularFireDatabase, private http: HttpClient) {
    super();
  }

  getEmailTemplates() {
    return this.db.object(this.dbPath).valueChanges().pipe(first()).toPromise();
  }

  streamEmailTemplates() {
    return this.db.object(this.dbPath).valueChanges();
  }

  updateEmailTemplate(group, name, lang, template) {
    return this.db.object(this.dbPath + '/' + group + '/' + name + '/' + lang).set(template);
  }

  deleteEmailTemplate(group, name, lang) {
    return this.db.object(this.dbPath + '/' + group + '/' + name + '/' + lang).remove();
  }

  testEmailTemplate(group: string, name: string, lang: string, email: string, isEndToEnd: boolean) {
    const body = {
      templateGroup: group,
      templateName: name,
      language: lang,
      email,
      isEndToEnd: isEndToEnd ? 'true' : 'false',
    };

    return this.http
      .post(this.endpoint + '/test', body)
      .pipe(first())
      .toPromise() as Promise<unknown>;
  }
}
