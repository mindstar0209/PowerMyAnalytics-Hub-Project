import {Injectable} from '@angular/core';
import {BaseService} from '@core/services/base.service';
import {first} from 'rxjs/operators';
import {HttpClient} from '@angular/common/http';
import {environment} from '../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class FeedbackService extends BaseService {
  readonly endpoint = environment.apiEndpoint + '/http-feedback';
  // TODO - add fields sanitization
  constructor(private http: HttpClient) {
    super();
  }
  sendSurveyFeedback(feedbackData) {
    return this.http
      .post(this.endpoint + '/create-survey-response', feedbackData)
      .pipe(first())
      .toPromise() as Promise<unknown>;
  }
}
