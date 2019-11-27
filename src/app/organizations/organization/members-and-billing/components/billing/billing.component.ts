import { Component, OnInit } from '@angular/core';
import { Select } from '@ngxs/store';
import { OrganizationsState } from '@store/organizations/organizations.state';
import { Observable } from 'rxjs';
import { OrganizationModel } from '../../../../../../../shared/types/organization';

@Component({
  selector: 'app-billing',
  templateUrl: './billing.component.html',
  styleUrls: ['./billing.component.scss']
})
export class BillingComponent implements OnInit {

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  constructor() {
    //
  }

  ngOnInit() {
    //
  }

}
