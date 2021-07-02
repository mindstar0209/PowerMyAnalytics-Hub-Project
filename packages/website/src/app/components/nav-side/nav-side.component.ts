import {Component, Input, OnInit} from '@angular/core';
import {Params} from '@angular/router';
import {Observable} from 'rxjs';
import {filter, map, tap} from 'rxjs/operators';
import {Select} from '@ngxs/store';
import {OrganizationModel} from '@pma/shared/types/organization';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {trigger, state, style, transition, animate} from '@angular/animations';

import {faAlbumCollection} from '@fortawesome/pro-solid-svg-icons/faAlbumCollection';
import {faHouseUser} from '@fortawesome/pro-solid-svg-icons/faHouseUser';
import {faFileExport} from '@fortawesome/pro-solid-svg-icons/faFileExport';
import {faTools} from '@fortawesome/pro-solid-svg-icons/faTools';
import {faObjectGroup} from '@fortawesome/pro-solid-svg-icons/faObjectGroup';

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
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Input() params: Observable<Params> | undefined;

  organizationId = '';

  menuGroups = [
    {
      groupTitleKey: 'overview',
      groupIcon: faHouseUser,
      groupRoute: 'overview',
      groupItems: []
    },
    {
      groupTitleKey: 'reports',
      groupIcon: faObjectGroup,
      groupRoute: 'integrations',
      groupItems: [
        {
          titleKey: 'reports.dataExplorer',
          route: 'hub',
          iconImage: '/assets/icons/compass.png'
        },
        {
          titleKey: 'reports.dataStudio',
          route: 'google-data-studio',
          iconImage: '/assets/icons/google-data-studio.png'
        },
        {
          titleKey: 'reports.googleSheets',
          route: 'google-sheets',
          iconImage: '/assets/icons/google-sheets.png'
        },
        {
          titleKey: 'reports.excel',
          route: 'excel',
          iconImage: '/assets/icons/excel.png'
        }
      ]
    },
    {
      groupTitleKey: 'sources',
      groupIcon: faAlbumCollection,
      groupRoute: 'sources',
      groupItems: []
    },
    {
      groupTitleKey: 'exports',
      groupIcon: faFileExport,
      groupRoute: 'integrations',
      groupItems: [
        {
          titleKey: 'exports.googleAnalytics',
          route: 'google-analytics',
          iconImage: '/assets/icons/google-analytics.png'
        },
        {
          titleKey: 'exports.sql',
          route: 'sql',
          iconImage: '/assets/icons/google-data-studio.png'
        },
        {
          titleKey: 'exports.bigQuery',
          route: 'big-query',
          iconImage: '/assets/icons/bigquery.png'
        },
        {
          titleKey: 'exports.api',
          route: 'api',
          iconImage: '/assets/icons/gear.png'
        }
      ]
    },
    {
      groupTitleKey: 'tools',
      groupIcon: faTools,
      groupRoute: '',
      groupItems: [
        {
          titleKey: 'tools.templates',
          route: 'templates',
          iconImage: '/assets/icons/chart.png'
        },
        {
          titleKey: 'tools.schemaExplorer',
          route: 'schema-explorer',
          iconImage: '/assets/icons/schema.png'
        },
        {
          titleKey: 'tools.downtimeMonitor',
          route: 'downtime-monitor',
          iconImage: '/assets/icons/shield.png'
        }
      ]
    }
  ];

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
