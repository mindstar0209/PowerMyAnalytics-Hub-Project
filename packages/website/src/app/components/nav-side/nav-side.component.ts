import { trigger, state, style, transition, animate } from '@angular/animations';
import { Component, Input, OnInit } from '@angular/core';
import { Params } from '@angular/router';
import { Observable } from 'rxjs';
import {distinctUntilChanged, filter, map, takeUntil, tap} from 'rxjs/operators';
import {Select, Store} from '@ngxs/store';
import {ActivatedRoute, Router} from '@angular/router';
import {OrganizationModel} from '@pma/shared/types/organization';
import {OrganizationsState} from '@store/organizations/organizations.state';
import { IconName } from '@fortawesome/fontawesome-svg-core';

interface NavMenu {
  title: string;
  href?: string;
  link?: string;
}

@Component({
  selector: 'app-nav-side',
  templateUrl: './nav-side.component.html',
  styleUrls: ['./nav-side.component.scss'],
  /*
  animations: [
    trigger('bodyExpansion', [
      state('collapsed', style({height: '0px', display: 'none'})),
      state('expanded', style({height: '*', display: 'block'})),
      transition('expanded <=> collapsed', animate('225ms cubic-bezier(0.4,0.0,0.2,1)')),
    ]),
  ],
  */
})
export class NavSideComponent implements OnInit {
  @Input() params: Observable<Params> | undefined;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  organizationId = '';

  menuIntegrations = {
    groupTitleKey: 'reports',
    groupRoute: 'integrations',
    groupItems: [
      {
        titleKey: 'reports.dataExplorer',
        route: 'hub',
        icon: 'object-group' as IconName, //['fas', 'object-group'],
        iconImage: ''
      },
      {
        titleKey: 'reports.dataStudio',
        route: 'google-data-studio',
        icon: '',
        iconImage: '/assets/icons/google-sheets.png'
      },
      {
        titleKey: 'reports.googleSheets',
        route: 'google-sheets',
        icon: '',
        iconImage: '/assets/icons/google-sheets.png'
      },
      {
        titleKey: 'reports.excel',
        route: 'excel',
        icon: '',
        iconImage: '/assets/icons/excel.png'
      }
   ]
  };

  constructor() {
  }

  ngOnInit(): void {
    this.organization$.pipe(
      filter(Boolean),
      tap((organization: OrganizationModel) => {
        this.organizationId = organization.id;
      })
    ).subscribe();
  }
}
