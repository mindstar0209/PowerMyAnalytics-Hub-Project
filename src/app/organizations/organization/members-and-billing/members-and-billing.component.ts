import { Component, OnInit } from '@angular/core';
import { Select } from '@ngxs/store';
import { OrganizationsState } from '@store/organizations/organizations.state';
import { Observable } from 'rxjs';
import { OrganizationModel } from '../../../../../shared/models/organization.model';

@Component({
  selector: 'app-members-and-billing',
  templateUrl: './members-and-billing.component.html',
  styleUrls: ['./members-and-billing.component.scss']
})
export class MembersAndBillingComponent implements OnInit {

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  constructor() { }

  ngOnInit() {
  }

}
