import {Component, Input, OnInit} from '@angular/core';
import {Params} from '@angular/router';
import {Observable} from 'rxjs';
import {filter, map, tap} from 'rxjs/operators';
import {Select} from '@ngxs/store';
import {OrganizationModel} from '@pma/shared/types/organization';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {IconName} from '@fortawesome/free-brands-svg-icons';
import {UserModel} from '@pma/shared/types/user';
import {menuGroups, NavItemGroup} from '@shared/utils/navigation';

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
  menuGroups: NavItemGroup[] = [];

  socials: Array<{ icon: IconName, href: string }> = [
    {icon: 'linkedin-in', href: 'https://www.linkedin.com/company/power-my-analytics/'},
    {icon: 'twitter', href: 'https://twitter.com/ShowMeROI'},
    {icon: 'facebook-f', href: 'https://www.facebook.com/PowerMyAnalytics/'},
  ];

  constructor() {
    this.menuGroups = menuGroups;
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
