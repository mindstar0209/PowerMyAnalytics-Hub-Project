import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {combineLatest, Observable} from 'rxjs';
import {OrganizationModel, SubscriptionPlan} from '@pma/shared/types/organization';
import {BaseComponent} from '@shared/components/base/base.component';
import {MatTableDataSource} from '@angular/material/table';
import {filter, takeUntil, tap} from 'rxjs/operators';
import {FetchPricingInfo} from '@store/app/app.actions';
import {AppStatePricingModel} from '@store/app/app.state';
import {TranslocoService} from '@ngneat/transloco';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {calculateBilling} from '@pma/shared/utils/billing/billing';

interface PlanInfo {
  plan: SubscriptionPlan;
  title: string;
  code: string;
  isYearly: boolean;
}

@Component({
  selector: 'app-billing-explain',
  templateUrl: './billing-explain.component.html',
  styleUrls: ['./billing-explain.component.scss'],
})
export class BillingExplainComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.app.pricing) pricing$: Observable<AppStatePricingModel>;
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;

  translationPathRoot = 'organizations.organization.billing.';
  translationPath = 'organizations.organization.billing.explain.';

  // Pricing plan

  planInfo: PlanInfo = {
    plan: null,
    title: '',
    code: '',
    isYearly: false,
  };

  planLimits = {accounts: 0, businessLocations: 0, members: 0, dataSources: 0, spreadsheets: 0};
  planAddons = {accounts: 0, businessLocations: 0, members: 0, dataSources: 0, spreadsheets: 0};

  // Datasource breakdown

  dataSources: string[] = [];
  dataSourceBreakdownData: any[] = [];
  dataSourceBreakdown: MatTableDataSource<any>;
  dataSourceBreakdownColumns: string[] = ['connector', 'accounts', 'businessLocations'];

  // Cost breakdown

  totalGrand = 0;
  totalPlan = 0;
  totalAddons = 0;
  costBreakdownData: any[] = [];
  costBreakdown: MatTableDataSource<any>;
  costBreakdownColumns: string[] = [
    'rowLabel',
    'plan',
    'dataSources',
    'accounts',
    'locations',
    'users',
    'spreadsheets',
  ];

  constructor(private store: Store, private transloco: TranslocoService) {
    super();
  }

  ngOnInit(): void {
    this.updateCurrentOnChange();
    this.store.dispatch(FetchPricingInfo);
  }

  hasAddons(): boolean {
    if (
      this.planAddons.dataSources > 0 ||
      this.planAddons.accounts > 0 ||
      this.planAddons.businessLocations > 0 ||
      this.planAddons.members > 0 ||
      this.planAddons.spreadsheets > 0
    ) {
      return true;
    } else {
      return false;
    }
  }

  private updateCurrentOnChange() {
    combineLatest([this.pricing$, this.organization$])
      .pipe(
        filter(all => all.every(a => Boolean(a))),
        tap(([pricing, organization]) => {
          // Get all data for the page
          const allData = calculateBilling(organization, pricing);
          // Set plan info
          this.planInfo = {
            plan: allData.plan,
            title: this.transloco.translate(this.translationPathRoot + 'plans.plans.' + allData.plan.id),
            code: allData.planCode,
            isYearly: allData.planIsYearly,
          };

          this.planLimits = allData.limits;
          this.planAddons = allData.addons;

          // Set dataSources and dataSourceBreakdown, sorting connectors by name
          this.dataSourceBreakdownData = allData.dataSourceBreakdownData;
          this.dataSourceBreakdownData = this.dataSourceBreakdownData.sort((a, b) =>
            a.connector < b.connector ? -1 : 1
          );
          this.dataSourceBreakdown = new MatTableDataSource(this.dataSourceBreakdownData);
          this.dataSources = Object.keys(allData.dataSources).sort((a, b) => (a < b ? -1 : 1));

          // Set costBreakdown, adding translations
          this.costBreakdownData = allData.costBreakDown.costBreakdownData;
          this.costBreakdownData[0].accounts = this.transloco.translate(
            this.translationPath + this.costBreakdownData[0].accounts
          );
          this.costBreakdownData[0].dataSources = this.transloco.translate(
            this.translationPath + this.costBreakdownData[0].dataSources
          );
          this.costBreakdownData[0].locations = this.transloco.translate(
            this.translationPath + this.costBreakdownData[0].locations
          );
          this.costBreakdownData[0].users = this.transloco.translate(
            this.translationPath + this.costBreakdownData[0].users
          );
          this.costBreakdownData[0].spreadsheets = this.transloco.translate(
            this.translationPath + this.costBreakdownData[0].spreadsheets
          );

          this.costBreakdownData[0].plan = this.planInfo.title;
          this.costBreakdownData[1].rowLabel = this.transloco.translate(
            this.translationPath + this.costBreakdownData[1].rowLabel
          );
          this.costBreakdownData[2].rowLabel = this.transloco.translate(
            this.translationPath + this.costBreakdownData[2].rowLabel
          );
          this.costBreakdownData[3].rowLabel = this.transloco.translate(
            this.translationPath + this.costBreakdownData[3].rowLabel
          );
          // Don't show cost breakdown columns for 'user' and 'spreadsheet' when they are unlimited
          this.costBreakdownColumns = ['rowLabel', 'plan', 'accounts', 'connectors', 'locations'];
          if (this.planInfo.plan.members) {
            this.costBreakdownColumns.push('users');
          }

          if (this.planInfo.plan.spreadsheets !== undefined && this.planInfo.plan.spreadsheets === 0) {
            this.costBreakdownColumns.push('spreadsheets');
          }

          this.costBreakdown = new MatTableDataSource(this.costBreakdownData);

          // Set cost totals
          this.totalAddons = allData.costBreakDown.totals.totalAddons;
          this.totalPlan = allData.costBreakDown.totals.totalPlan;
          this.totalGrand = allData.costBreakDown.totals.totalGrand;

          // Include addon pricing in datasource breakdown
          this.dataSourceBreakdownData.forEach(data => {
            data.accountsCost = allData.costBreakDown.addonAccountPrice;
            data.businessLocationsCost = allData.costBreakDown.addonLocationPrice;
            data.dataSourcesCost = allData.costBreakDown.addonDataSourcesPrice;
          });
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }
}
