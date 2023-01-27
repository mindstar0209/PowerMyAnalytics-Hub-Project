import {HttpClient, HttpHeaders} from '@angular/common/http';
import {Component, ViewChild} from '@angular/core';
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
  @ViewChild('SAML') samlForm: NgForm;
  submitURL = 'https://accounts.zohoportal.eu/accounts/csamlresponse/30006987189';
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
        // setTimeout(() => this.samlForm.ngSubmit.emit(), 1000);
        window.setTimeout(function () {
          document.forms[0].submit();
        }, 0);
      },
      error: e => {
        return console.error(e);
      },
      complete: () => {
        return console.info('complete');
      },
    });
  }

  onSubmit(form: any, e: any): void {
    //Note that I added 'e' and calling the event target's .submit()
    e.target.submit();
  }
}
