import { Component, Input, OnInit } from '@angular/core';
import { Select } from '@ngxs/store';
import { OrganizationsState } from '@store/organizations/organizations.state';
import { Observable } from 'rxjs';
import { OrganizationModel } from '../../../../../../shared/models/organization.model';

@Component({
  selector: 'app-organization-title',
  templateUrl: './organization-title.component.html',
  styleUrls: ['./organization-title.component.scss']
})
export class OrganizationTitleComponent implements OnInit {

  @Input() organization: OrganizationModel;

  @Select(OrganizationsState.list) organizations$: Observable<OrganizationModel[]>;

  constructor() { }

  ngOnInit() {
  }

}
