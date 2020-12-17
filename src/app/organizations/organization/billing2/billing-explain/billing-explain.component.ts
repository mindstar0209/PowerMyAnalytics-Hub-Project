import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {combineLatest, Observable, of} from 'rxjs';
import {OrganizationModel, SubscriptionPlan} from '../../../../../../shared/types/organization';
import {BaseComponent} from '@shared/components/base/base.component';
import {MatTableDataSource} from '@angular/material/table';
import {filter, takeUntil, tap} from 'rxjs/operators';
import {FetchPricingInfo} from '@store/app/app.actions';
import {AppStatePricingModel} from '@store/app/app.state';
import {TranslocoService} from '@ngneat/transloco';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';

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

  // Pricing plans

  pricingAddons: any[];
  plan: any;
  planCurrentCode: string;
  planIsYearly: boolean;
  planLimits = { accounts: 0, businessLocations: 0, members: 0, dataSources: 0, spreadsheets: 0 };
  planAddons = { accounts: 0, businessLocations: 0, members: 0, spreadsheets: 0 };

  // Datasource breakdown

  dataSources: string[] = [];
  dataSourceBreadkdownData: any[] = [];
  dataSourceBreakdown: MatTableDataSource<any>;
  dataSourceBreakdownColumns: string[] = ['connector', 'accounts', 'businessLocations'];

  // Cost breakdown

  planTitle = 'Plan';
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

  private updateCurrentOnChange() {
    combineLatest([this.pricing$, this.organization$]).pipe(
      filter(all => all.every(a => Boolean(a))),
      tap(([pricing, organization]) => {
        console.log('Org users :', organization.usersData);
        console.log('Pricing:', pricing);

        this.pricingAddons = Array.from(pricing.addons);

         // Account addons for each plan (account-cart, account-biz, account-pro, account-agen)
         // Alacarte plan uses volume pricing
         // TODO BILLING: Remove when added to Firesore

        this.pricingAddons.push({
          accounts: 1,
          businessLocations: 0,
          dataSources: 0,
          id: 'account-cart',
          members: 0,
          monthlyCode: 'ADD-ACCT',
          monthlyPrice: 9.95,
          yearlyCode: 'ADD-ACCT-YRLY',
          yearlyPrice: 9.95 * 10,
          volumeLimit1: 2,
          volumeLimit2: 7,
          monthlyPriceVolume1: 8.35,
          yearlyPriceVolume1: 8.35 * 10,
          monthlyPriceVolume2: 6.25,
          yearlyPriceVolume2: 6.25 * 10
        });

        this.pricingAddons.push({
          accounts: 1,
          businessLocations: 0,
          dataSources: 0,
          spreadsheets: 0,
          id: 'account-biz',
          members: 0,
          monthlyCode: 'ADD-ACCT-BIZ',
          monthlyPrice: 8.35,
          yearlyCode: 'ADD-ACCT-BIZ-YRLY',
          yearlyPrice: 8.35 * 10
        });

        this.pricingAddons.push({
          accounts: 1,
          businessLocations: 0,
          dataSources: 0,
          spreadsheets: 0,
          id: 'account-pro',
          members: 0,
          monthlyCode: 'ADD-ACCT-PRO',
          monthlyPrice: 6.25,
          yearlyCode: 'ADD-ACCT-PRO-YRLY',
          yearlyPrice: 6.25 * 10
        });

        this.pricingAddons.push({
          accounts: 1,
          businessLocations: 0,
          dataSources: 0,
          spreadsheets: 0,
          id: 'account-agen',
          members: 0,
          monthlyCode: 'ADD-ACCT-AGEN2',
          monthlyPrice: 2.25,
          yearlyCode: 'ADD-ACCT-AGEN2-YRLY',
          yearlyPrice: 2.25 * 10
        });

        // Spreadsheet TODO BILLING: Remove spreadsheet addon when it has been added to Firestore

        this.pricingAddons.push({
          accounts: 0,
          businessLocations: 0,
          dataSources: 0,
          spreadsheets: 1,
          id: 'spreadsheet',
          members: 0,
          monthlyCode: 'ADD-SS',
          monthlyPrice: 49.95,
          yearlyCode: 'ADD-SS-YRLY',
          yearlyPrice: 49.95 * 10
        });

        console.log('Pricing addons:', this.pricingAddons);

        // Get datasource usage breakdown

        this.getUsageBreakdown(organization);
        console.log('Datasource breakdown data:', this.dataSourceBreadkdownData);

        // Get current plan

        this.plan = pricing.plans.find(p => [p.monthlyCode, p.yearlyCode].indexOf(organization.billing.planCode) > -1);
        this.planCurrentCode = organization.billing.planCode;

        this.planIsYearly = false;
        if (organization.billing.planCode.match(/YRLY/)) {
          this.planIsYearly = true;
        }

        console.log('Pricing plan:', organization.billing.planCode, this.plan, this.planIsYearly);

        if (this.plan) {
          // Set plan limits explicitly, using -1 to mean inifinity for use in HTML template

          this.planLimits = {
            accounts: this.plan.accounts,
            businessLocations: this.plan.businessLocations,
            members: this.plan.members || -1,
            dataSources: this.plan.dataSources || -1,
            spreadsheets: this.plan.spreadsheets || 0
          };

          // Calculate addons

          this.planAddons = {
            accounts: 0,
            businessLocations: 0,
            members: 0,
            spreadsheets: 0
          };

          // Spreadsheet addon
          this.planAddons.spreadsheets =
            (this.planLimits.spreadsheets === 0 && organization.billing.addons.spreadsheets && organization.billing.addons.spreadsheets === 1) ? 1 : 0;

          // Member addons
          this.planAddons.members = (this.planLimits.members === -1) ? 0 : Math.max(0, organization.usersData.length - this.planLimits.members);

          // Business location addons
          this.dataSourceBreadkdownData.forEach(breakdown => {
            this.planAddons.businessLocations += Math.max(0, breakdown.businessLocations - this.planLimits.businessLocations);
          });

          // Account addons:  Reduce each connector accounts usage by the allowed accounts, but only for the most-used datasources up to the datasource limit of the plan
          this.dataSourceBreadkdownData.sort((a, b) => a.accounts > b.accounts ? -1 : 1);
          console.log('dataSourceBreadkdownData sorted:', this.dataSourceBreadkdownData);

          this.dataSourceBreadkdownData.forEach( (connectorUsage, i) => {
            if (this.planLimits.dataSources === -1 || i < this.planLimits.dataSources) {
              connectorUsage.accountsAllowed = this.planLimits.accounts;
              connectorUsage.accountsAddon = Math.max(0, connectorUsage.accounts - this.planLimits.accounts);
            }
            else {
              connectorUsage.accountsAllowed = 0;
              connectorUsage.accountsAddon = connectorUsage.accounts;
            }

            this.planAddons.accounts += connectorUsage.accountsAddon;
          });

          console.log('dataSourceBreadkdownData (after counting addons):', this.dataSourceBreadkdownData);
          console.log('planLimits, planAddons:', this.planLimits, this.planAddons);

          // Cost breakdown

          const translationPathPlan = this.translationPathRoot + 'planCode.' + organization.billing.planCode;
          this.planTitle = this.transloco.translate(translationPathPlan);
          this.calculateCostBreakdown(pricing);

          // Don't show columns for 'user' and 'spreadsheet' in cost breakdown when umlimited

          this.costBreakdownColumns = ['rowLabel', 'plan', 'accounts', 'locations'];

          if (this.plan.members) {
            this.costBreakdownColumns.push('users');
          }

          if (this.plan.spreadsheets && this.plan.spreadsheets === 0) {
            this.costBreakdownColumns.push('spreadsheets');
          }

          // Set table datasource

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
        accounts: data[connector].accounts,
        accountsAddon: 0, // The number of account addons that will be counted towards the bill
        accountsAllowed: 0 // The number of accounts allowed by the plan
      });
    });

    // Sort connectors by name

    this.dataSourceBreadkdownData = this.dataSourceBreadkdownData
      .slice()
      .sort((a, b) => a.connector < b.connector ? -1 : a.connector > b.connector ? 1 : 0);

    this.dataSources = Object.keys(data).sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
  }

  calculateCostBreakdown(pricing: any) {
    this.costBreakdownData = [];

    this.costBreakdownData.push({
      rowType: 'header',
      rowLabel: '',
      plan: this.planTitle,
      accounts: this.transloco.translate(this.translationPath + 'column-cost-accounts'),
      locations: this.transloco.translate(this.translationPath + 'column-cost-locations'),
      users: this.transloco.translate(this.translationPath + 'column-cost-users'),
      spreadsheets: this.transloco.translate(this.translationPath + 'column-cost-spreadsheets'),
    });

    // Get addons

    const addonLocation = this.pricingAddons.find(a => a.id === 'location');
    const addonUser = this.pricingAddons.find(a => a.id === 'member');
    const addonSpreadsheet = this.pricingAddons.find(a => a.id === 'spreadsheet');
    // const addonAccount = this.pricingAddons.find(a => a.id === 'account');

    // Get account addon, calculate volume pricing

    const planCurrentCodeBase = this.planCurrentCode.split('-')[0];
    const addonAccountId = 'account-' + planCurrentCodeBase.toLowerCase(); // account-cart, account-biz, account-pro, account-agen
    const addonAccount = this.pricingAddons.find(a => a.id === addonAccountId);
    const addonAccountPrice = this.calculateAddonAccountPrice(this.planAddons.accounts, addonAccount, this.planIsYearly);
    console.log('Addon account:', addonAccountId, this.planAddons.accounts, addonAccount, addonAccountPrice);

    this.costBreakdownData.push({
      rowType: 'price',
      rowLabel: this.transloco.translate(this.translationPath + 'column-cost-unit-price'),
      plan: this.planIsYearly ? this.plan.yearlyPrice : this.plan.monthlyPrice,
      // accounts: this.planIsYearly ? addonAccount.yearlyPrice : addonAccount.monthlyPrice,
      accounts: addonAccountPrice,
      locations: this.planIsYearly ? addonLocation.yearlyPrice : addonLocation.monthlyPrice,
      users: this.planIsYearly ? addonUser.yearlyPrice : addonUser.monthlyPrice,
      spreadsheets: this.planIsYearly ? addonSpreadsheet.yearlyPrice : addonSpreadsheet.monthlyPrice
    });

    this.costBreakdownData.push({
      rowType: 'quantity',
      rowLabel: this.transloco.translate(this.translationPath + 'column-cost-quantity'),
      plan: 1,
      accounts: this.planAddons.accounts,
      locations: this.planAddons.businessLocations,
      users: this.planAddons.members,
      spreadsheets: this.planAddons.spreadsheets
    });

    this.costBreakdownData.push({
      rowType: 'total',
      rowLabel: this.transloco.translate(this.translationPath + 'column-cost-totals'),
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
  }

  calculateAddonAccountPrice(addonQuantity: number, planAddon: any, isYearly: boolean) {
    // Get addon price using volume pricing

    let addonPrice = isYearly ? planAddon.yearlyPrice : planAddon.monthlyPrice; // Base pricing (tier 0)

    if (planAddon.volumeLimit2 && addonQuantity > planAddon.volumeLimit2) {
      addonPrice = isYearly ? planAddon.yearlyPriceVolume2 : planAddon.monthlyPriceVolume2; // Tier 2
    } else if (planAddon.volumeLimit1 && addonQuantity > planAddon.volumeLimit1) {
      addonPrice = isYearly ? planAddon.yearlyPriceVolume1 : planAddon.monthlyPriceVolume1; // Tier 1
    }

    return addonPrice;
  }
}
