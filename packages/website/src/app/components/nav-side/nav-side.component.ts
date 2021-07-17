import {Component, Input, OnInit} from '@angular/core';
import {Params} from '@angular/router';
import {Observable} from 'rxjs';
import {filter, map, tap} from 'rxjs/operators';
import {Select} from '@ngxs/store';
import {OrganizationModel} from '@pma/shared/types/organization';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {IconName} from '@fortawesome/free-brands-svg-icons';

@Component({
  selector: 'app-nav-side',
  templateUrl: './nav-side.component.html',
  styleUrls: ['./nav-side.component.scss'],
})
export class NavSideComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Input() params: Observable<Params> | undefined;

  organizationId = '';

  menuGroups = [
    {
      groupTitleKey: 'overview',
      groupIcon: 'dashboard', //'house-user' as IconName,
      groupRoute: 'overview',
      groupRouteIsOrganization: true,
      groupItems: []
    },
    {
      groupTitleKey: 'reports',
      groupIcon: 'analytics', //'object-group' as IconName,
      groupRoute: 'integrations',
      groupRouteIsOrganization: true,
      groupItems: [
        {
          titleKey: 'reports.dataExplorer',
          route: 'hub',
          iconImage: '',//'/assets/icons/compass.png'
          icon: 'explore'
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
      groupIcon: 'layers', //'album-collection' as IconName,
      groupRoute: 'providers',
      groupRouteIsOrganization: true,
      groupItems: []
    },
    {
      groupTitleKey: 'exports',
      groupIcon: 'exit_to_app', //'file-export' as IconName,
      groupRoute: 'integrations',
      groupRouteIsOrganization: true,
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
        /*
        {
          titleKey: 'exports.bigQuery',
          route: 'big-query',
          iconImage: '/assets/icons/bigquery.png'
        },
        */
        {
          titleKey: 'exports.api',
          route: 'api',
          iconImage: '', //'/assets/icons/gear.png'
          icon: 'settings'
        }
      ]
    },
    {
      groupTitleKey: 'tools',
      groupIcon: 'construction', //'tools' as IconName,
      groupRoute: 'resources',
      groupRouteIsOrganization: false,
      groupItems: [
        {
          titleKey: 'tools.templates',
          route: 'screenshots',
          iconImage: '', //'/assets/icons/chart.png'
          icon: 'analytics'
        },
        {
          titleKey: 'tools.schemaExplorer',
          route: 'schema',
          iconImage: '', //'/assets/icons/schema.png'
          icon: 'schema'
        },
        {
          titleKey: 'tools.downtimeMonitor',
          route: 'status',
          iconImage: '', //'/assets/icons/shield.png'
          icon: 'health_and_safety'
        }
      ]
    }
  ];

  socials: Array<{ icon: IconName, href: string }> = [
    {icon: 'linkedin-in', href: 'https://www.linkedin.com/company/power-my-analytics/'},
    {icon: 'twitter', href: 'https://twitter.com/ShowMeROI'},
    {icon: 'facebook-f', href: 'https://www.facebook.com/PowerMyAnalytics/'},
  ];

  constructor() {
  }

  ngOnInit(): void {
    this.organization$.pipe(
      filter<OrganizationModel>(Boolean),
      tap((organization: OrganizationModel) => {
        this.organizationId = organization.id;
      })
    ).subscribe();
  }
}
