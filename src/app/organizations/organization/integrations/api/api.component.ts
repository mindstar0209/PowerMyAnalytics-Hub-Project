import {Component} from '@angular/core';
import {Select} from '@ngxs/store';
import {Observable} from 'rxjs';
import {UserModel} from '../../../../../../shared/types/user';

interface APIEndpoint {
  type: 'GET' | 'POST';
  url: string;
  title: string;
}

@Component({
  selector: 'app-api',
  templateUrl: './api.component.html',
  styleUrls: ['./api.component.scss']
})
export class ApiComponent  {

  @Select(state => state.auth.user) userState$: Observable<UserModel>;

}
