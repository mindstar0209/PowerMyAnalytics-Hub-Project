import {HttpClient, HttpHeaders} from '@angular/common/http';
import {Component} from '@angular/core';
import {environment} from '../../../environments/environment';
import {Router, ActivatedRoute, ParamMap} from '@angular/router';
import {Observable, tap} from 'rxjs';
import {switchMap} from 'rxjs/operators';
import {FormGroup, FormControl, FormBuilder} from '@angular/forms';
import {NgForm} from '@angular/forms';
@Component({
  selector: 'app-saml',
  templateUrl: './saml.component.html',
  styleUrls: ['./saml.component.scss'],
})
export class SamlComponent {
  submitURL = ''; //'https://accounts.zohoportal.eu/accounts/csamlresponse/30006987189';
  editqueForm = this.fb.group({
    SAMLResponse: [''],
    RelayState: [''],
  });
  SAMLResponse = '';
  RelayState = '';
  constructor(private http: HttpClient, private route: ActivatedRoute, private fb: FormBuilder) {
    console.log('SamlComponent');
  }

  ngOnInit() {
    const SAMLRequest = this.route.snapshot.queryParamMap.get('SAMLRequest'); //this.route.snapshot.paramMap.get('SAMLRequest');
    const RelayState = this.route.snapshot.queryParamMap.get('RelayState');
    type Res = {AcsUrl: string; SAMLResponse: string; RelayState: string};
    this.editqueForm.setValue({SAMLResponse: 'assada', RelayState: 'sdfsdfsd'});
    // this.http.get(environment.apiEndpoint + '/http-providers').subscribe({
    this.http.post(environment.apiEndpoint + '/http-p2/samlp', {SAMLRequest, RelayState}).subscribe({
      // this.http.get(environment.apiEndpoint + '/http-samlRequest').subscribe({
      next: async (v: Res) => {
        console.log(v);
        this.SAMLResponse = v.SAMLResponse;
        this.RelayState = v.RelayState;
        this.submitURL = v.AcsUrl;
        // const httpOptions = {
        //   headers: new HttpHeaders({
        //     Accept: 'text/html, application/xhtml+xml, */*',
        //     'Content-Type': 'application/json',
        //   }),
        //   // responseType: 'text'
        // };
        // let body = new URLSearchParams();
        // body.set('SAMLResponse', v.SAMLResponse);
        // body.set('RelayState', v.RelayState);

        // let options = {
        //   headers: new HttpHeaders()
        //     .set('Content-Type', 'application/x-www-form-urlencoded')
        //     .set(
        //       'Accept',
        //       'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9'
        //     ),
        // };
        // this.http.post(v.AcsUrl, body, options).subscribe({
        //   next: v2 => {
        //     console.log(v2);
        //   },
        //   error: e => {
        //     console.error('download error:', e);
        //   },
        //   complete: () => {
        //     console.log('Completed file download.');
        //   },
        // });
      },
      error: e => {
        return console.error(e);
      },
      complete: () => {
        return console.info('complete');
      },
    });
    // .pipe(map((providers: ConnectorProvider[]) => providers.map(this.transformer.transform)));

    // type Res = {AcsUrl: string; SAMLResponse: string; RelayState: string};
    // // this.http.get('http://localhost:5100/power-my-analytics/us-central1/http-samlRequest').subscribe({
    // this.http.get('/api/').subscribe({
    //   next: (v: Res) => {
    //     window.location.href = `${v.AcsUrl}?SAMLResponse=${v.SAMLResponse}&RelayState=${v.RelayState}`;
    //     return console.log(v);
    //   },
    //   error: e => {
    //     return console.error(e);
    //   },
    //   complete: () => {
    //     return console.info('complete');
    //   },
    // });
  }

  onSubmit(form: any, e: any): void {
    //Note that I added 'e' and calling the event target's .submit()
    e.target.submit();
  }
}
