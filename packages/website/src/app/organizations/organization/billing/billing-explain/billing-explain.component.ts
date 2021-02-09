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

interface PlanInfo {
  plan: SubscriptionPlan;
  title: string;
  code: string;
  isYearly: boolean;
}

@Component({
  selector: 'app-billing-explain',
  templateUrl: './billing-explain.component.html',
  styleUrls: ['./billing-explain.component.scss']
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
    isYearly: false
  };

  planLimits = {accounts: 0, businessLocations: 0, members: 0, dataSources: 0, spreadsheets: 0};
  planAddons = {accounts: 0, businessLocations: 0, members: 0, spreadsheets: 0};

  // Datasource breakdown

  dataSources: string[] = [];
  dataSourceBreadkdownData: any[] = [];
  dataSourceBreakdown: MatTableDataSource<any>;
  dataSourceBreakdownColumns: string[] = ['connector', 'accounts', 'businessLocations'];

  // Cost breakdown

  totalGrand = 0;
  totalPlan = 0;
  totalAddons = 0;
  costBreakdownData: any[] = [];
  costBreakdown: MatTableDataSource<any>;
  costBreakdownColumns: string[] = ['rowLabel', 'plan', 'accounts', 'locations', 'users', 'spreadsheets'];

  constructor(private store: Store,
              private transloco: TranslocoService) {
    super();
  }

  ngOnInit(): void {
    this.updateCurrentOnChange();
    this.store.dispatch(FetchPricingInfo);
  }

  calculateCostBreakdown(pricing: any) {
    this.costBreakdownData = [];

    this.costBreakdownData.push({
      rowType: 'header',
      rowLabel: '',
      plan: this.planInfo.title,
      accounts: this.transloco.translate(this.translationPath + 'columnCostAccounts'),
      locations: this.transloco.translate(this.translationPath + 'columnCostLocations'),
      users: this.transloco.translate(this.translationPath + 'columnCostUsers'),
      spreadsheets: this.transloco.translate(this.translationPath + 'columnCostSpreadsheets'),
    });

    // Get addons

    const addonLocation = pricing.addons.find(a => a.id === 'location');
    const addonUser = pricing.addons.find(a => a.id === 'member');
    const addonSpreadsheet = pricing.addons.find(a => a.id === 'spreadsheet');

    // Get account addon, handling volume pricing

    const planCurrentCodeBase = this.planInfo.code.split('-')[0];
    const planCurrentCodeLower = planCurrentCodeBase.toLowerCase();
    const planCurrentCodeCapitalized = planCurrentCodeLower.charAt(0).toUpperCase() + planCurrentCodeLower.slice(1);
    const addonAccountId = 'account' + planCurrentCodeCapitalized; // accountCart, accountBiz, accountPro, accountAgen

    const addonAccount = pricing.addons.find(a => a.id === addonAccountId);
    const addonAccountPrice = this.calculateAddonPrice(this.planAddons.accounts, addonAccount, this.planInfo.isYearly);
    const addonLocationPrice = this.calculateAddonPrice(this.planAddons.businessLocations, addonLocation, this.planInfo.isYearly);

    // Set plan price, showing 0 for alacarte

    const planPrice = planCurrentCodeBase === 'CART' ? 0 : (this.planInfo.isYearly ? this.planInfo.plan.yearlyPrice : this.planInfo.plan.monthlyPrice);

    this.costBreakdownData.push({
      rowType: 'price',
      rowLabel: this.transloco.translate(this.translationPath + 'columnCostUnitPrice'),
      plan: planPrice,
      accounts: addonAccountPrice,
      locations: addonLocationPrice,
      users: this.planInfo.isYearly ? addonUser.yearlyPrice : addonUser.monthlyPrice,
      spreadsheets: this.planInfo.isYearly ? addonSpreadsheet.yearlyPrice : addonSpreadsheet.monthlyPrice
    });

    this.costBreakdownData.push({
      rowType: 'quantity',
      rowLabel: this.transloco.translate(this.translationPath + 'columnCostQuantity'),
      plan: 1,
      accounts: this.planAddons.accounts,
      locations: this.planAddons.businessLocations,
      users: this.planAddons.members,
      spreadsheets: this.planAddons.spreadsheets
    });

    this.costBreakdownData.push({
      rowType: 'total',
      rowLabel: this.transloco.translate(this.translationPath + 'columnCostTotals'),
      plan: this.costBreakdownData[2].plan * this.costBreakdownData[1].plan,
      accounts: this.costBreakdownData[2].accounts * this.costBreakdownData[1].accounts,
      locations: this.costBreakdownData[2].locations * this.costBreakdownData[1].locations,
      users: this.costBreakdownData[2].users * this.costBreakdownData[1].users,
      spreadsheets: this.costBreakdownData[2].spreadsheets * this.costBreakdownData[1].spreadsheets
    });

    this.costBreakdown = new MatTableDataSource(this.costBreakdownData);

    // Totals

    this.totalAddons =
      this.costBreakdownData[3].accounts +
      this.costBreakdownData[3].locations +
      this.costBreakdownData[3].users +
      this.costBreakdownData[3].spreadsheets;

    this.totalPlan = this.costBreakdownData[3].plan;
    this.totalGrand = this.totalPlan + this.totalAddons;

    // Include addon pricing in datasource breakdown

    this.dataSourceBreadkdownData.forEach(data => {
      data.accountsCost = addonAccountPrice;
      data.businessLocationsCost = addonLocationPrice;
    });
  }

  calculateAddonPrice(addonQuantity: number, planAddon: any, isYearly: boolean) {
    // Get addon price, handling volume pricing. E.G. {1: 9.95, 3: 8.35, 8: 6.25}

    let addonPrice = 0;
    let volumePricing;

    if (isYearly && planAddon.yearlyPriceVolume) {
      volumePricing = planAddon.yearlyPriceVolume;
    } else if (!isYearly && planAddon.monthlyPriceVolume) {
      volumePricing = planAddon.monthlyPriceVolume;
    }

    if (volumePricing) {
      const volumeMinimums = Object.keys(volumePricing).map(volume => parseInt(volume, 10)).sort((a, b) => b - a);
      for (const volumeMininum of volumeMinimums) {
        if (addonQuantity >= volumeMininum) {
          addonPrice = volumePricing[volumeMininum.toString()];
          break;
        }
      }
    } else if (isYearly) {
      addonPrice = planAddon.yearlyPrice;
    } else {
      addonPrice = planAddon.monthlyPrice;
    }

    return addonPrice;
  }

  hasAddons(): boolean {
    if (this.planAddons.accounts > 0 ||
      this.planAddons.businessLocations > 0 ||
      this.planAddons.members > 0 ||
      this.planAddons.spreadsheets > 0) {
      return true;
    } else {
      return false;
    }
  }

  private updateCurrentOnChange() {
    combineLatest([this.pricing$, this.organization$]).pipe(
      filter(all => all.every(a => Boolean(a))),
      tap(([pricing, organization]) => {
        // Get datasource usage breakdown
        this.getUsageBreakdown(organization);

        // Get current plan info
        const plan = pricing.plans.find(p => [p.monthlyCode, p.yearlyCode].indexOf(organization.billing.planCode) > -1);
        if (plan) {
          this.planInfo = {
            plan,
            title: this.transloco.translate(this.translationPathRoot + 'planCode.' + organization.billing.planCode),
            code: organization.billing.planCode,
            isYearly: organization.billing.planCode.indexOf('YRLY') > -1 ? true : false
          };

          // Set plan limits explicitly, using -1 to mean inifinity for easy comparison in HTML template
          this.planLimits = {
            accounts: this.planInfo.plan.accounts,
            businessLocations: this.planInfo.plan.businessLocations,
            members: this.planInfo.plan.members || -1,
            dataSources: this.planInfo.plan.dataSources || -1,
            spreadsheets: this.planInfo.plan.spreadsheets || 0
          };

          // Calculate addons
          this.planAddons = {
            accounts: 0,
            businessLocations: 0,
            members: 0,
            spreadsheets: 0
          };

          // Spreadsheet addon
          this.planAddons.spreadsheets = (this.planLimits.spreadsheets === 0 && organization.billing.addons.spreadsheets === 1) ? 1 : 0;

          // Member addons
          this.planAddons.members = (this.planLimits.members === -1) ? 0 : Math.max(0, organization.usersData.length - this.planLimits.members);

          // Business location addons
          this.dataSourceBreadkdownData.forEach(breakdown => {
            this.planAddons.businessLocations += Math.max(0, breakdown.businessLocations - this.planLimits.businessLocations);
          });

          // Account addons:  Reduce each connector accounts usage by the allowed accounts, but only for the most-used datasources up to the datasource limit of the plan
          this.dataSourceBreadkdownData.sort((a, b) => a.accounts > b.accounts ? -1 : 1);

          this.dataSourceBreadkdownData.forEach((connectorUsage, i) => {
            if (this.planLimits.dataSources === -1 || i < this.planLimits.dataSources) {
              connectorUsage.accountsAllowed = this.planLimits.accounts;
              connectorUsage.accountsAddon = Math.max(0, connectorUsage.accounts - this.planLimits.accounts);
            } else {
              connectorUsage.accountsAllowed = 0;
              connectorUsage.accountsAddon = connectorUsage.accounts;
            }

            this.planAddons.accounts += connectorUsage.accountsAddon;
          });
          // console.log('planLimits, planAddons:', this.planLimits, this.planAddons);

          // Get cost breakdown. Don't show columns for 'user' and 'spreadsheet' in cost breakdown when umlimited
          this.calculateCostBreakdown(pricing);
          this.costBreakdownColumns = ['rowLabel', 'plan', 'accounts', 'locations'];

          if (this.planInfo.plan.members) {
            this.costBreakdownColumns.push('users');
          }

          if (this.planInfo.plan.spreadsheets && this.planInfo.plan.spreadsheets === 0) {
            this.costBreakdownColumns.push('spreadsheets');
          }

          this.dataSourceBreakdown = new MatTableDataSource(this.dataSourceBreadkdownData);
        }
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  private getUsageBreakdown(org: OrganizationModel) {
    // Build data for connector usage breakdown

    this.dataSourceBreadkdownData = [];
    const data = {};

    for (const con of org.connections.values()) {
      for (const [connector, usage] of Object.entries(con.usage)) {
        if (!(connector in data)) {
          data[connector] = {
            accounts: 0,
            businessLocations: 0
          };
        }

        if (connector !== 'google_mybusiness') {
          data[connector].accounts += Object.keys(usage as any).length; // Add count of distinct accounts
        } else {
          data[connector].businessLocations += Object.keys(usage as any).length;
        }
      }
    }

    Object.keys(data).forEach(connector => {
      this.dataSourceBreadkdownData.push({
        connector,
        businessLocations: data[connector].businessLocations,
        businessLocationsCost: 0,
        accounts: data[connector].accounts,
        accountsAddon: 0, // The number of account addons that will be counted towards the bill
        accountsAllowed: 0, // The number of accounts allowed by the plan
        accountsCost: 0
      });
    });

    // Sort connectors by name

    this.dataSourceBreadkdownData = this.dataSourceBreadkdownData.sort((a, b) => a.connector < b.connector ? -1 : 1);
    this.dataSources = Object.keys(data).sort((a, b) => a < b ? -1 : 1);
  }
}
