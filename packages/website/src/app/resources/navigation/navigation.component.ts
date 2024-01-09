import {Component, OnInit} from '@angular/core';
import {BaseComponent} from '@shared/components/base/base.component';
import {Observable} from 'rxjs';
import {filter, takeUntil, tap} from 'rxjs/operators';
import {Select} from '@ngxs/store';
import {OrganizationModel} from '@pma/shared/types/organization';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {menuGroups, NavItemGroup} from '@shared/utils/navigation';
import {ActivatedRoute, NavigationEnd, Router} from '@angular/router';

@Component({
  selector: 'app-navigation',
  templateUrl: './navigation.component.html',
  styleUrls: ['./navigation.component.scss'],
})
export class NavigationComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  organizationId: string;
  navGroupKey: string;
  navGroup: NavItemGroup;

  constructor(private router: Router, private activatedRoute: ActivatedRoute) {
    super();
  }

  ngOnInit(): void {
    this.navGroupKey = this.activatedRoute.snapshot.paramMap.get('id');
    this.setNavGroup();

    this.organization$
      .pipe(
        filter<OrganizationModel>(Boolean),
        tap((organization: OrganizationModel) => {
          this.organizationId = organization.id;
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    this.router.events.subscribe(e => {
      if (e instanceof NavigationEnd) {
        const urlPieces = e.url.split('/');
        this.navGroupKey = urlPieces[urlPieces.length - 1];
        this.setNavGroup();
      }
    });
  }

  setNavGroup() {
    // Show navigation for specific menu group
    this.navGroup = menuGroups.find(g => g.groupTitleKey === this.navGroupKey);
  }

  getRoute(navGroup: any, groupItem: any): string[] {
    if (navGroup.groupRouteIsOrganization) {
      if (groupItem.route === 'exports') {
        // Handle exports routes explicitly because they include an extra level in the route
        if (groupItem.textKey === 'bigQuery') {
          return ['/organizations', this.organizationId, navGroup.groupRoute, groupItem.route, 'google_bigquery'];
        } else if (groupItem.textKey === 'ftp') {
          return ['/organizations', this.organizationId, navGroup.groupRoute, groupItem.route, 'ftp'];
        } else if (groupItem.textKey === 'mysql') {
          return ['/organizations', this.organizationId, navGroup.groupRoute, groupItem.route, 'mysql'];
        }
      } else {
        return ['/organizations', this.organizationId, navGroup.groupRoute, groupItem.route];
      }
    } else {
      return ['/' + navGroup.groupRoute, groupItem.route];
    }
  }
}
