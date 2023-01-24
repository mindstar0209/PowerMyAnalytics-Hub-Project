import {HttpClient, HttpHeaders} from '@angular/common/http';
import {Component} from '@angular/core';

@Component({
  selector: 'app-saml',
  templateUrl: './saml.component.html',
  styleUrls: ['./saml.component.scss'],
})
export class SamlComponent {
  constructor(private http: HttpClient) {
    console.log('SamlComponent');
    const token = sessionStorage.getItem('accessToken');
    const httpOptions = {
      headers: new HttpHeaders({
        'Content-Type': 'application/json',
        Authorization: token,
      }),
    };
    let data = {name: 'Dale Nguyen'};
    this.http
      .post('http://localhost:5000/power-my-analytics/us-central1/http-samlRequest', data, httpOptions)
      .subscribe({
        next: v => console.log(v),
        error: e => console.error(e),
        complete: () => console.info('complete'),
      });
  }
}
