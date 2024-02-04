import {Component, OnInit} from '@angular/core';
import {BaseComponent} from '@shared/components/base/base.component';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {distinctUntilChanged, filter, map, takeUntil, tap} from 'rxjs/operators';
import {OrganizationsState, OrganizationStats} from '@core/store/organizations/organizations.state';
import {ConnectorsStateModel} from '@core/store/connectors/connectors.state';
import {ConnectorUsage, OrganizationModel} from '@pma/shared/types/organization';
import {GoogleAnalyticsStateModel} from '@core/store/google-analytics/google-analytics.state';
import {Router} from '@angular/router';
import {PublicUserData} from '../../../../../../shared/types/user';
import {uniq} from 'lodash';
import {getAllAccountUsage, getAllAccountUsageOld} from '@pma/shared/utils/usage/usage';
import {SyncTemplateStatuses} from '@core/store/connectors/connectors.actions';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {EntityLogModel} from '@pma/shared/types/logs';
import {ConnectorModel} from '@pma/shared/types/connector/connector.model';
import {ProgressComponent} from 'src/app/components/progress/progress.component';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';

interface Step {
  isCompleted: boolean;
  navigateKey: string;
  navigateKeyAdditional?: string;
}

@Component({
  selector: 'app-overview',
  templateUrl: './overview.component.html',
  styleUrls: ['./overview.component.scss'],
})
export class OverviewComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(OrganizationsState.stats) organizationStats$: Observable<OrganizationStats>;
  @Select(state => state.googleAnalytics) googleAnalytics$: Observable<GoogleAnalyticsStateModel>;
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;

  loaderDialog: MatDialogRef<ProgressComponent>;

  // Organization
  organizationId: string;
  organizationUsers: PublicUserData[] = [];

  // Show top connectors used by the organization
  connectorsCollection: ConnectorModel[] = [];
  organizationConnectorsUnique: string[] = [];
  organizationConnectorsTop: string[];
  organizationConnectorsTopCount = 7;
  organizationConnectorsTopCountOver = 0;

  // Connector and account usage
  organizationConnectorUsage: ConnectorUsage[];

  organizationStats: OrganizationStats = {jobsCount: 0, databaseSize: 0};
  organizationAccountsCount = 0;
  organizationBillingStatus = 'live';
  useOldUsage = false; // Use new usage format

  // Getting started steps
  steps: Step[] = [];
  stepsTotal = 0;
  stepsCompleted = -1;
  progressValue = 50;

  // Steps progress
  isDataSourceAdded: boolean;
  isMemberInvited: boolean;
  isBillingAddressAdded: boolean;
  isBillingPaymentAdded: boolean;
  isReportCreated: boolean;

  // Trial
  trialDays = 14;
  trialDaysRemaining = 0;
  isExtendedTrial = false;

  // Support
  urlTrialExtend =
    'https://forms.powermyanalytics.com/powermyanalytics/form/TrialExtensionRequest/formperma/ulEeg0Pty6i5ZAU3MlFmiq_tVs1NpDZqVoEpZELWGtU';
  urlSupport = 'https://support.powermyanalytics.com/portal/en/home';

  // Connector outage
  logBuckets: Dictionary<EntityLogModel[]> = {};
  connectorsOutage: Dictionary<boolean> = {}; // Key is connection, value is whether the connector outage is caused by PMA
  connectorsOutageCount = 0;
  connectorsOutageTopCount = 2;

  constructor(private router: Router, private dialog: MatDialog, private store: Store) {
    super();
    this.resetOrganization();
  }

  ngOnInit(): void {
    this.loaderDialog = this.dialog.open(ProgressComponent, {
      disableClose: true,
      panelClass: 'custom-loading-dialog',
    });

    // Organization status
    this.organization$
      .pipe(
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
          this.organizationAccountsCount = organization.connections.size;

          this.organizationConnectorsUnique = uniq(this.organizationConnectorUsage.map(conn => conn.connector)).sort(
            (a, b) =>
              this.connectorsCollection.findIndex(c => c.type === a) <
              this.connectorsCollection.findIndex(c => c.type === b)
                ? -1
                : 1
          );

          if (this.organizationConnectorsUnique.length > this.organizationConnectorsTopCount) {
            this.organizationConnectorsTop = this.organizationConnectorsUnique.slice(
              0,
              this.organizationConnectorsTopCount
            );
            this.organizationConnectorsTopCountOver =
              this.organizationConnectorsUnique.length - this.organizationConnectorsTopCount;
          } else {
            this.organizationConnectorsTop = this.organizationConnectorsUnique;
            this.organizationConnectorsTopCountOver = 0;
          }

          this.connectorsOutageCount = Object.keys(this.connectorsOutage).filter(
            c => this.organizationConnectorsUnique.indexOf(c) > -1
          ).length;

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
        })
      )
      .subscribe();

    // Organization database stats
    this.organizationStats$
      .pipe(
        distinctUntilChanged(),
        tap((organizationStats: OrganizationStats) => {
          this.organizationStats = Object.assign({}, organizationStats);
          this.organizationStats.jobsCount = Math.floor(this.organizationStats.jobsCount / 5);
          // console.log('Stats:', this.organizationStats);
        })
      )
      .subscribe();

    // Organization connector outages
    this.store.dispatch(new SyncTemplateStatuses());

    this.connectors$
      .pipe(
        distinctUntilChanged(),
        filter(state => Boolean(state.historicStatuses)),
        tap(({collection, templateStatus, historicStatuses}) => {
          this.connectorsCollection = collection;
          // console.log('Outage data', templateStatus, historicStatuses);

          // Build log history for each connector
          this.logBuckets = {};
          collection.forEach(c => (this.logBuckets[c.type] = []));

          historicStatuses.forEach(log => {
            if (log.params.connector in this.logBuckets) {
              this.logBuckets[log.params.connector].push(log);
            }
          });

          Object.keys(this.logBuckets).forEach(k => {
            this.logBuckets[k] = this.logBuckets[k].sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1));
          });

          // Get current status for each connector that is having an outage
          this.connectorsOutage = {};
          let outageTopCount = 0;
          collection.forEach(connnector => {
            // A connector is experiencing outage when the template status is false and outage logs exist
            const logsCount = this.logBuckets[connnector.type].length;

            if (!templateStatus[connnector.type] && logsCount > 0 && outageTopCount < this.connectorsOutageTopCount) {
              outageTopCount++;

              // Determine type of outage from last log
              let outageIsPma = false;
              let message = '';
              const logLast = this.logBuckets[connnector.type][logsCount - 1];

              if (logLast.params.messages) {
                message = logLast.params.messages.join('');
                if (message.indexOf('"executionId"') > -1) {
                  outageIsPma = true;
                }
              }

              this.connectorsOutage[connnector.type] = outageIsPma;
            }
            // console.log('Connector outage:', connnector.type, templateStatus[connnector.type], logsCount);
          });

          // Set a count of connector outages specfically for the organizations connections
          this.connectorsOutageCount = Object.keys(this.connectorsOutage).filter(
            c => this.organizationConnectorsUnique.indexOf(c) > -1
          ).length;
          // console.log('Outage status', this.connectorsOutage);
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
    this.loaderDialog.close();
  }

  resetOrganization() {
    this.isDataSourceAdded = false;
    this.isMemberInvited = false;
    this.isBillingAddressAdded = false;
    this.isBillingPaymentAdded = false;
    this.isReportCreated = false;

    this.organizationUsers = [];
    this.organizationConnectorsTop = [];
    this.organizationConnectorUsage = [];
  }

  setSteps() {
    // Define steps
    this.steps = [];

    this.steps.push({
      isCompleted: this.isDataSourceAdded,
      navigateKey: 'sources',
    } as Step);

    this.steps.push({
      isCompleted: this.isReportCreated,
      navigateKey: 'reports',
    } as Step);

    this.steps.push({
      isCompleted: this.isBillingPaymentAdded,
      navigateKey: 'payment',
      navigateKeyAdditional: 'trialExtend',
    } as Step);

    // Progress
    this.stepsTotal = this.steps.length;
    this.stepsCompleted = this.steps.filter(s => s.isCompleted).length;
    this.progressValue = (this.stepsCompleted * 100) / this.stepsTotal;
    // console.log('Steps completed:', this.stepsCompleted, this.stepsTotal);
  }

  navigate(navigateKey: string) {
    switch (navigateKey) {
      case 'reports':
        this.router.navigate(['/resources', 'navigation', 'reports']);
        break;
      case 'outage':
        this.router.navigate(['/resources', 'status']);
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
      case 'support':
        window.open(this.urlSupport, '_blank');
        break;
    }
  }
}
