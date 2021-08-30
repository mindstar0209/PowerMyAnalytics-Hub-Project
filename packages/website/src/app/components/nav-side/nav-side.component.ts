import {Component, Input, OnInit} from '@angular/core';
import {Params} from '@angular/router';
import {Observable} from 'rxjs';
import {filter, map, tap} from 'rxjs/operators';
import {Select} from '@ngxs/store';
import {OrganizationModel} from '@pma/shared/types/organization';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {IconName} from '@fortawesome/free-brands-svg-icons';
import {UserModel} from '@pma/shared/types/user';

interface NavItem {
  titleKey: string;
  route: string;
  iconImage?: string;
  icon?: string;
  isAdmin?: boolean;
}

interface NavItemGroup {
  groupTitleKey: string;
  groupIcon: string;
  groupRoute: string;
  groupRouteIsOrganization: boolean;
  groupItems: NavItem[];
  isAdmin?: boolean;
}

@Component({
  selector: 'app-nav-side',
  templateUrl: './nav-side.component.html',
  styleUrls: ['./nav-side.component.scss'],
})
export class NavSideComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  @Input() params: Observable<Params> | undefined;

  organizationId: string;
  isAdmin = false;

  menuGroups: NavItemGroup[] = [
    {
      groupTitleKey: 'overview',
      groupIcon: 'dashboard',
      groupRoute: 'overview',
      groupRouteIsOrganization: true,
      groupItems: []
    },
    {
      groupTitleKey: 'reports',
      groupIcon: 'analytics',
      groupRoute: 'integrations',
      groupRouteIsOrganization: true,
      groupItems: [
        {
          titleKey: 'reports.dataStudio',
          route: 'google-data-studio',
          iconImage: 'google-data-studio.png'
        },
        {
          titleKey: 'reports.googleSheets',
          route: 'google-sheets',
          iconImage: 'google-sheets.png'
        },
        {
          titleKey: 'reports.excel',
          route: 'excel',
          iconImage: 'excel.png'
        },
        {
          titleKey: 'reports.dataExplorer',
          route: 'explorer',
          iconImage: '',
          icon: 'explore'
        }
      ]
    },
    {
      groupTitleKey: 'sources',
      groupIcon: 'layers',
      groupRoute: 'sources',
      groupRouteIsOrganization: true,
      groupItems: []
    },
    {
      groupTitleKey: 'exports',
      groupIcon: 'exit_to_app',
      groupRoute: 'integrations',
      groupRouteIsOrganization: true,
      groupItems: [
        {
          titleKey: 'exports.googleAnalytics',
          route: 'google-analytics',
          iconImage: 'google-analytics.png'
        },
        {
          titleKey: 'exports.sql',
          route: 'sql',
          iconImage: 'sql.jpg'
        },
        /*
        {
          titleKey: 'exports.bigQuery',
          route: 'big-query',
          iconImage: 'bigquery.png'
        },
        */
        {
          titleKey: 'exports.api',
          route: 'api',
          icon: 'api'
        }
      ]
    },
    {
      groupTitleKey: 'tools',
      groupIcon: 'construction',
      groupRoute: 'resources',
      groupRouteIsOrganization: false,
      groupItems: [
        {
          titleKey: 'tools.templates',
          route: 'screenshots',
          icon: 'analytics',
        },
        {
          titleKey: 'tools.schemaExplorer',
          route: 'schema',
          icon: 'schema'
        },
        {
          titleKey: 'tools.downtimeMonitor',
          route: 'status',
          icon: 'health_and_safety',
          isAdmin: true,
        },
        {
          titleKey: 'tools.plans',
          route: 'plans',
          icon: 'credit_card'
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

    this.user$.pipe(
      filter(Boolean),
      map((user: UserModel) => Boolean(user.isAdmin)),
      tap(isAdmin => this.isAdmin = isAdmin),
    ).subscribe();
  }
}
