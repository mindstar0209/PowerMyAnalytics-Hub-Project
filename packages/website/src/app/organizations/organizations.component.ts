import {Component, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationsStateModel} from '@store/organizations/organizations.state';
import {filter, first, takeUntil, tap} from 'rxjs/operators';
import {getFirstKey} from '@pma/shared/utils';

@Component({
  selector: 'app-organizations',
  templateUrl: './organizations.component.html',
  styleUrls: ['./organizations.component.scss']
})
export class OrganizationsComponent extends BaseComponent implements OnInit {
  organizationRoute = '';

  constructor(private store: Store, private router: Router, private route: ActivatedRoute) {
    super();
  }

  ngOnInit() {
    // Allow navigation to GENERIC path within organization. E.G. https://hub.powermyanalytics.com/organizations?orgRoute=integrations/api
    if ('orgRoute' in this.route.snapshot.queryParams) {
      this.organizationRoute = '/' + this.route.snapshot.queryParams.orgRoute;
    }

    this.navigateToOrganization();
  }

  private navigateToOrganization() {
    this.store.select<OrganizationsStateModel>(state => state.organizations.selectedId).pipe(
      filter(Boolean),
      first(),
      tap(selectedId => {
        // console.log('Navigate to organization:', selectedId);
        this.router.navigate([`organizations/${selectedId}${this.organizationRoute}`], { queryParamsHandling: 'merge'});
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

}
