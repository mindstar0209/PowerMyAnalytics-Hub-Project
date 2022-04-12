import {Component, OnInit} from '@angular/core';
import {BaseComponent} from '@shared/components/base/base.component';
import {Select} from '@ngxs/store';
import {Observable} from 'rxjs';
import {distinctUntilChanged, filter, map, tap} from 'rxjs/operators';
import {OrganizationsState} from '@core/store/organizations/organizations.state';
import {ConnectorsStateModel} from '@core/store/connectors/connectors.state';
import {ConnectorUsage, OrganizationModel} from '@pma/shared/types/organization';
import {GoogleAnalyticsStateModel} from '@core/store/google-analytics/google-analytics.state';
import {Router} from '@angular/router';
import {PublicUserData} from '../../../../../../shared/types/user';
import {uniq} from 'lodash';
import {getAllAccountUsage, getAllAccountUsageOld} from '@pma/shared/utils/usage/usage';

interface Step {
  isCompleted: boolean;
  navigateKey: string;
  navigateKeyAdditional?: string;
}

@Component({
  selector: 'app-overview',
  templateUrl: './overview.component.html',
  styleUrls: ['./overview.component.scss']
})
export class OverviewComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.googleAnalytics) googleAnalytics$: Observable<GoogleAnalyticsStateModel>;
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;

  organizationId: string;
  organizationUsers: PublicUserData[] = [];
  organizationConnectors: string[];
  organizationConnectorUsage: ConnectorUsage[];
  organizationBillingStatus = 'live';
  useOldUsage = false; // Use new usage format

  steps: Step[] = [];
  stepsTotal = 0;
  stepsCompleted = -1;
  progressValue = 50;

  isDataSourceAdded: boolean;
  isMemberInvited: boolean;
  isBillingAddressAdded: boolean;
  isBillingPaymentAdded: boolean;
  isReportCreated: boolean;

  trialDays = 14;
  trialDaysRemaining = 0;

  isExtendedTrial = false;
  urlTrialExtend = 'https://forms.powermyanalytics.com/powermyanalytics/form/TrialExtensionRequest/formperma/ulEeg0Pty6i5ZAU3MlFmiq_tVs1NpDZqVoEpZELWGtU';

  constructor(private router: Router) {
    super();
    this.resetOrganization();
  }

  ngOnInit(): void {
    this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      tap((organization: OrganizationModel) => {
        // Reset status
        this.organizationId = organization.id;
        this.organizationBillingStatus = organization.billing.status;
        this.resetOrganization();

        // Get status
        if (organization.connections && organization.connections.size > 0) {
          this.isDataSourceAdded = true;
        }

        if (organization.usersData && organization.usersData.length > 1) {
          this.isMemberInvited = true;
        }

        if (organization.details) {
          this.isBillingAddressAdded = true;
        }

        if (organization.billing.paymentMethod) {
          this.isBillingPaymentAdded = true;
        }

        // Get connection usage

        this.organizationConnectorUsage = [];
        if (this.useOldUsage) {
          this.organizationConnectorUsage = getAllAccountUsageOld(organization);
        } else {
          this.organizationConnectorUsage = getAllAccountUsage(organization);
        }

        if (this.organizationConnectorUsage.length > 0) {
          this.isReportCreated = true;
        }

        // Widgets data
        this.organizationUsers = organization.usersData || [];
        this.organizationConnectors = uniq(this.organizationConnectorUsage.map(conn => conn.connector));

        // Steps data
        const trialBeginDate = new Date(organization.createdAt.getTime());
        const trialEndDate = new Date(trialBeginDate.getTime());
        trialEndDate.setDate(trialEndDate.getDate() + this.trialDays);
        this.trialDaysRemaining = Math.ceil((trialEndDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));

        // Handle extended trial
        // console.log('trialDaysRemaining:', this.trialDaysRemaining);
        if (organization.billing.status === 'trial' && this.trialDaysRemaining < 0) {
          this.isExtendedTrial = true;
        }

        this.setSteps();
      }),
    ).subscribe();
  }

  resetOrganization() {
    this.isDataSourceAdded = false;
    this.isMemberInvited = false;
    this.isBillingAddressAdded = false;
    this.isBillingPaymentAdded = false;
    this.isReportCreated = false;

    this.organizationUsers = [];
    this.organizationConnectors = [];
    this.organizationConnectorUsage = [];
  }

  setSteps() {
    // Define steps
    this.steps = [];

    this.steps.push({
      isCompleted: this.isDataSourceAdded,
      navigateKey: 'sources'
    } as Step);

    this.steps.push({
      isCompleted: this.isReportCreated,
      navigateKey: 'reports'
    } as Step);

    this.steps.push({
      isCompleted: this.isBillingPaymentAdded,
      navigateKey: 'payment',
      navigateKeyAdditional: 'trialExtend'
    } as Step);

    // Progress
    this.stepsTotal = this.steps.length;
    this.stepsCompleted = this.steps.filter(s => s.isCompleted).length;
    this.progressValue = this.stepsCompleted * 100 / this.stepsTotal;
    // console.log('Steps completed:', this.stepsCompleted, this.stepsTotal);
  }

  navigate(navigateKey: string) {
    switch (navigateKey) {
      case 'reports':
        this.router.navigate(['/resources', 'navigation', 'reports']);
        break;
      case 'sources':
        this.router.navigate(['organizations', this.organizationId, 'sources']);
        break;
      case 'members':
        this.router.navigate(['organizations', this.organizationId, 'members']);
        break;
      case 'payment':
        this.router.navigate(['organizations', this.organizationId, 'billing']);
        break;
      case 'trialExtend':
        window.open(this.urlTrialExtend, '_blank');
        break;
      case 'billing':
        this.router.navigate(['organizations', this.organizationId, 'billing', 'explain']);
        break;
    }
  }
}
