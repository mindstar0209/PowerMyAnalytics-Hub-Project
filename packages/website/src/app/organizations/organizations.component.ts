import {Component, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationsStateModel} from '@store/organizations/organizations.state';
import {filter, first, takeUntil, tap} from 'rxjs/operators';
import {OrganizationModel} from '@pma/shared/types/organization';
import {UserModel} from '@pma/shared/types/user';

@Component({
  selector: 'app-organizations',
  templateUrl: './organizations.component.html',
  styleUrls: ['./organizations.component.scss']
})
export class OrganizationsComponent extends BaseComponent implements OnInit {
  organizationRoute;

  constructor(private store: Store, private router: Router, private route: ActivatedRoute) {
    super();
  }

  ngOnInit() {
    // Allow navigation to GENERIC path within organization. E.G. https://hub.powermyanalytics.com/organizations?orgRoute=integrations/api
    if ('orgRoute' in this.route.snapshot.queryParams) {
      this.organizationRoute = this.route.snapshot.queryParams.orgRoute;
    }

    this.navigateToOrganization();
  }

  private navigateToOrganization() {
    this.store.select<OrganizationsStateModel>(state => state.organizations.selectedId).pipe(
      filter(Boolean),
      first(),
      tap((selectedId: string) => {
        // console.log('Navigate to organization:', selectedId);
        if (this.organizationRoute && this.isZohoFormRedirect()) {
          this.redirectToZohoForm(selectedId);
        } else {
          this.organizationRoute = this.organizationRoute ? '/' + this.organizationRoute : '';
          this.router.navigate([`organizations/${selectedId}${this.organizationRoute}`], {queryParamsHandling: 'merge'});
        }
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  isZohoFormRedirect(): boolean {
    if (this.organizationRoute.indexOf('zohoForm') > -1 && this.route.snapshot.queryParams.formBase && this.route.snapshot.queryParams.formId) {
      return true;
    }
    return false;
  }

  redirectToZohoForm(selectedId: string) {
    // Get subscriptionId
    const organization = this.store.snapshot().organizations.entities[selectedId] as OrganizationModel;

    // Get user email and first and last names
    const user = this.store.snapshot().auth.user as UserModel;
    const userNameParts = user.displayName.split(' ');
    const userNameFirst = encodeURIComponent(userNameParts[0]);
    const userNameLast = encodeURIComponent(userNameParts.length === 2 ? userNameParts[1] : userNameParts.slice(1, userNameParts.length).join(' '));
    const userEmail = encodeURIComponent(user.email);

    // Redirect to requested Zoho form with query params to populate form fields
    // E.G. https://hub.powermyanalytics.com/organizations?orgRoute=zohoForm&formBase=https%3A%2F%2Fforms.zohopublic.com%2Fpowermyanalytics%2Fform&formId=TechnicalSupportTicket/formperma/movOd7NY0m418RhDgm6AOhp79UX1byM0S9hkqyg9D8Y
    const queryParams = `first=${userNameFirst}&last=${userNameLast}&subscription=${organization.billing.subscriptionId}&email=${userEmail}`;
    const formUrlBase = this.route.snapshot.queryParams.formBase;
    const formUrlId = this.route.snapshot.queryParams.formId;
    const formUrl = formUrlBase + '/' + formUrlId + '?' + queryParams;
    // console.log('Zoho form url:', formUrl);

    window.open(formUrl, '_self');
  }
}
