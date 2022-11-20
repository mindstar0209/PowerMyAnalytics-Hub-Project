import {Component, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationsStateModel} from '@store/organizations/organizations.state';
import {filter, first, takeUntil, tap} from 'rxjs/operators';
import {OrganizationModel} from '@pma/shared/types/organization';
import {UserModel} from '@pma/shared/types/user';
import {OrganizationsService} from '@core/services/organizations/organizations.service';
import {NotificationAction, NotificationModel} from '@pma/shared/types/notification';
import {PatchNotificationStatus} from '@core/store/notifications/notifications.actions';
import {wait} from '@pma/shared/utils/wait/wait';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';

@Component({
  selector: 'app-organizations',
  templateUrl: './organizations.component.html',
  styleUrls: ['./organizations.component.scss'],
})
export class OrganizationsComponent extends BaseComponent implements OnInit {
  organizationRoute;

  constructor(
    private store: Store,
    private router: Router,
    private route: ActivatedRoute,
    private organizationsService: OrganizationsService,
    private snackBar: MatSnackBar,
    private transloco: TranslocoService
  ) {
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
    const isZohoRedirect = this.isZohoFormRedirect();

    this.store
      .select<string>(state => state.organizations.selectedId)
      .pipe(
        filter(Boolean),
        first(),
        tap(async (selectedId: string) => {
          // console.log('Navigate to organization:', selectedId);
          if (isZohoRedirect) {
            this.redirectToZohoForm(selectedId);
          } else {
            // Handle organization invitation
            const organizationIdInvite = await this.handleInvitation();
            if (organizationIdInvite) {
              selectedId = organizationIdInvite;
            }

            // Handle Swagger OAuth with route /organizations?response_type=code&client_id=&redirect_uri=https:%2F%2Fapp.swaggerhub.com%2Foauth2_redirect&state=stateValue
            if (this.route.snapshot.queryParams.response_type && this.route.snapshot.queryParams.redirect_uri) {
              this.organizationRoute = 'providers';
            }

            this.organizationRoute = this.organizationRoute ? '/' + this.organizationRoute : '';
            this.router.navigate([`organizations/${selectedId}${this.organizationRoute}`], {
              queryParamsHandling: 'merge',
            });
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  isZohoFormRedirect(): boolean {
    if (this.organizationRoute === 'zohoForm') {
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
    const userNameLast = encodeURIComponent(
      userNameParts.length === 2 ? userNameParts[1] : userNameParts.slice(1, userNameParts.length).join(' ')
    );
    const userEmail = encodeURIComponent(user.email);

    // Build query params to populate Zoho form fields
    const planName = this.transloco.translate(
      'organizations.organization.billing.planCode.' + organization.billing.planCode
    );
    const queryParams =
      `first=${userNameFirst}&last=${userNameLast}` +
      `&email=${userEmail}` +
      `&subscription=${organization.billing.subscriptionId}` +
      `&plan=${planName}`;

    // Build Zoho form redirect url
    const formUrlBase = this.route.snapshot.queryParams.formBase;
    const formUrlId = this.route.snapshot.queryParams.formId;
    const formUrl = formUrlBase + '/' + formUrlId + '?' + queryParams;
    // console.log('Zoho form url:', formUrl);

    window.open(formUrl, '_self');
  }

  async handleInvitation(): Promise<string> {
    // Handle invitation acceptance
    let selectedId: string;

    if ('inviteAccept' in this.route.snapshot.queryParams) {
      const organizationIdInvite = this.route.snapshot.queryParams.inviteAccept;

      // Is user already a member of the inviting organization?
      const organizationsExisting = this.store.snapshot().organizations.entities;
      if (organizationIdInvite in organizationsExisting) {
        console.log('User is already a member of the inviting organization:', organizationIdInvite);
      } else {
        // Get invite notifications to the user for the organization
        const user = this.store.snapshot().auth.user as UserModel;
        const invitationNotifications = await this.organizationsService.getInvitationNotifications(
          user.uid,
          organizationIdInvite
        );
        // console.log('Invitation notifications:', invitationNotifications);

        // Get the first invite notification that was not already accepted or declined
        const invitationNotification = invitationNotifications.find(
          n => !n.status || ['accept', 'decline'].indexOf(n.status) === -1
        );
        if (invitationNotification) {
          // Add user to the inviting organization by accepting the invite notification. The user is added to the organization in notification.on-write
          // console.log('Accept invitation notification:', invitationNotification);
          this.store.dispatch(
            new PatchNotificationStatus(invitationNotification as NotificationModel, NotificationAction.Accept)
          );

          // Wait for the new organization to be streamed before redirecting to route 'organization' (and selecting the inviting organization)
          const translation = this.transloco.translate('organizations.organization.invitationAccept');
          this.snackBar.open(translation, null, {duration: 3000});
          await wait(3000);

          // Navigate to inviting organization
          selectedId = organizationIdInvite;
        }
      }
    }

    return selectedId;
  }
}
