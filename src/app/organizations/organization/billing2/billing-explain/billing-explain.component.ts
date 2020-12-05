import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {combineLatest, Observable, of} from 'rxjs';
import {OrganizationModel, SubscriptionPlan} from '../../../../../../shared/types/organization';
import {BaseComponent} from '@shared/components/base/base.component';
import {MatTableDataSource} from '@angular/material/table';
import {catchError, filter, switchMap, takeUntil, tap} from 'rxjs/operators';
import {FetchPricingInfo} from '@store/app/app.actions';
import {AppStatePricingModel} from '@store/app/app.state';
import {CancelPlan, ModifyAddonQuantity} from '@store/organizations/organizations.actions';
import {MatDialog} from '@angular/material/dialog';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';

import {ConnectorsStateModel} from '@store/connectors/connectors.state';


interface AddonData {
  id: string;
  count: number;
  limit: number;
  planLimit: number;
  usage: number;
}

interface BreakdownData {
  connector: string;
  accounts: number;
  locations: number;
}

@Component({
  selector: 'app-billing-explain',
  templateUrl: './billing-explain.component.html',
  styleUrls: ['./billing-explain.component.scss']
})
export class BillingExplainComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;
  @Select(state => state.app.pricing) pricing$: Observable<AppStatePricingModel>;

  translationPathRoot = 'organizations.organization.billing.';
  translationPath = 'organizations.organization.billing.explain.';

  plan: any;
  pricingAddons: any[];

  // Datasource breakdown

  dataSources: string[] = [];
  dataSourceBreadkdownData: any[] = [];
  dataSourceBreakdown: MatTableDataSource<BreakdownData>;
  dataSourceBreakdownColumns: string[] = ['connector', 'accounts', 'businessLocations'];
  
  planLimits = { accounts: 0, businessLocations: 0, members: 0, dataSources: 0, spreadsheets: 0 };
  planAddons = { accounts: 0, businessLocations: 0, members: 0, dataSources: 0, spreadsheets: 0 };

  // Cost breakdown

  planTitle = 'Plan';
  grandTotal = 0;
  costBreakdownData: any[] = [];
  costBreakdown: MatTableDataSource<BreakdownData>;
  //costBreakdownColumns: string[] = ['rowLabel', 'plan', 'datasources', 'accounts', 'locations', 'users', 'spreadsheets'];
  costBreakdownColumns: string[] = ['rowLabel', 'plan', 'accounts', 'locations', 'users', 'spreadsheets'];

  constructor(private store: Store,
              private snackBar: MatSnackBar,
              private transloco: TranslocoService,
              private dialog: MatDialog) {
    super();
  }

  ngOnInit(): void {
    this.updateCurrentOnChange();
    this.store.dispatch(FetchPricingInfo);
  }

  addonLimit(limit) {
    return isNaN(limit) ? 'Unlimited' : limit;
  }

  modifyAddon(addon: AddonData, quantity: number) {
    this.store.dispatch(new ModifyAddonQuantity(addon.id, quantity));
  }

  private updateCurrentOnChange() {
    combineLatest([this.pricing$, this.organization$]).pipe(
      filter(all => all.every(a => Boolean(a))),
      tap(([pricing, organization]) => {
        console.log('Org users :', organization.usersData);
        console.log('Pricing:', pricing);

        // TODO: Remove these addons when it has been added to Firestore

        this.pricingAddons = Array.from(pricing.addons);

        this.pricingAddons.push({
          accounts: 0,
          businessLocations: 0,
          dataSources: 0,
          id: "spreadsheet",
          members: 0,
          monthlyCode: "ADD-SS",
          monthlyPrice: 49.95,
          yearlyCode: "ADD-SS-YRLY",
          yearlyPrice: 49.95 * 12
        });

        /*
        this.pricingAddons.push({
          accounts: 0,
          businessLocations: 0,
          dataSources: 1,
          id: "datasource",
          members: 0,
          monthlyCode: "ADD-DS",
          monthlyPrice: 9.95,
          yearlyCode: "ADD-DS-YRLY",
          yearlyPrice: 9.95 * 12
        });
        */

        console.log('Pricing addons:', this.pricingAddons);
        
        // Datasource breakdown

        this.getUsageBreakdown(organization);
        this.dataSourceBreakdown = new MatTableDataSource(this.dataSourceBreadkdownData);
        console.log('Datasource breakdown data:', this.dataSourceBreadkdownData);

        // Plan usage

        this.plan = pricing.plans.find(p => [p.monthlyCode, p.yearlyCode].indexOf(organization.billing.planCode) > -1);
        console.log('Pricing plan (org):', organization.billing.planCode, this.plan);

        if (this.plan) {
          this.planLimits = {
            accounts: this.plan.accounts,
            businessLocations: this.plan.businessLocations,
            members: this.plan.members || -1,
            dataSources: this.plan.dataSources || -1,
            //spreadsheets: this.plan.spreadsheets || 0 // TODO: Uncomment when it has been added to Firestore
            spreadsheets: 0
          };

          // TODO: Plan 'Alacarte' should allow 1 account and 1 business location ?

          if (this.planLimits.accounts == 0) { this.planLimits.accounts = 1; };
          if (this.planLimits.businessLocations == 0) { this.planLimits.businessLocations = 1; };

          this.planAddons = {
            accounts: 0,
            businessLocations: 0,
            members: 0,
            dataSources: 0,
            spreadsheets: 0
          };

          this.planAddons.members = (this.planLimits.members === -1) ? 0 : organization.usersData.length - this.planLimits.members;
          this.planAddons.dataSources = (this.planLimits.dataSources === -1) ? 0 : this.dataSourceBreadkdownData.length - this.planLimits.dataSources;

          this.dataSourceBreadkdownData.forEach(breakdown => {
            this.planAddons.accounts += Math.max(0, breakdown.accounts - this.planLimits.accounts);
            this.planAddons.businessLocations += Math.max(0, breakdown.businessLocations - this.planLimits.businessLocations);
          });

          console.log('planLimits, planAddons:', this.planLimits, this.planAddons);

          // Cost breakdown

          const translationPathPlan = this.translationPathRoot + 'planCode.' + organization.billing.planCode;
          this.planTitle = this.transloco.translate(translationPathPlan);
          this.calculateCostBreakdown(pricing);

          // When users is unlimited or spreadsheet is included in plan, don't show those columns in cost breakdown

          this.costBreakdownColumns = ['rowLabel', 'plan', 'accounts', 'locations'];

          if (this.plan.members) {
            this.costBreakdownColumns.push('users');
          }

          if (this.plan.spreadsheets && this.plan.spreadsheets == 0) {
            this.costBreakdownColumns.push('spreadsheets');
          }
        }

        /*
        const planLimits = {member: 0, account: 0, location: 0};
        const limits = {member: 0, account: 0, location: 0};

        const add = (p: SubscriptionPlan, to: any, amount = 1) => {
          to.account += p.accounts * amount;
          to.member += p.members * amount;
          to.location += (p.businessLocations || 0) * (amount || 0);
        };

        if (plan) {
          add(plan, planLimits);
          add(plan, limits);
        }

        const billingAddons = organization.billing.addons;
        pricing.addons.forEach(p => add(p, limits, billingAddons ? billingAddons[p.id] || 0 : 0));

        console.log('Pricing plan (org) limits:', planLimits, limits);

        const usage = this.getUsage(organization);
        console.log('Usage:', usage);

        const addons = Object.entries(limits).map(([k, v]) => ({
          id: k,
          count: organization.billing.addons[k],
          usage: usage[k],
          limit: v,
          planLimit: planLimits[k]
        }));

        this.dataSource = new MatTableDataSource(addons);
        */
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  /*
  private getUsage(org: OrganizationModel) {
    let locations = 0;
    const dataSources: Dictionary<number> = {};
    for (const con of org.connections.values()) {
      for (const [connector, usage] of Object.entries(con.usage)) {
        if (!(connector in dataSources)) {
          dataSources[connector] = 0;
        }
        if (connector !== 'google_mybusiness') {
          dataSources[connector] += Object.keys(usage as any).length; // Distinct accounts
        } else {
          locations += Object.keys(usage as any).length;
        }
      }
    }
    const connectors = Object.keys(dataSources).length;
    const accounts = Math.max(0, ...Object.values(dataSources)); // Most accounts for any datasource?  Why?

    return {
      account: Math.max(accounts, connectors), // Why ?
      member: Object.keys(org.users).length,
      location: locations,
    };
  }
  */

  private getUsageBreakdown(org: OrganizationModel) {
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
          data[connector].accounts += Object.keys(usage as any).length; // Distinct accounts
        } else {
          data[connector].businessLocations += Object.keys(usage as any).length;
        }
      }
    }

    this.dataSourceBreadkdownData = [];
    
    Object.keys(data).forEach(connector => {
      this.dataSourceBreadkdownData.push({
        connector: connector,
        accounts: data[connector].accounts,
        businessLocations: data[connector].businessLocations
      });
    });

    // Sort by connector name
    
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
      //datasources: this.transloco.translate(this.translationPath + 'column-cost-datasources'),
      accounts: this.transloco.translate(this.translationPath + 'column-cost-accounts'),
      locations: this.transloco.translate(this.translationPath + 'column-cost-locations'),
      users: this.transloco.translate(this.translationPath + 'column-cost-users'),
      spreadsheets: this.transloco.translate(this.translationPath + 'column-cost-spreadsheets'),
    });

    this.costBreakdownData.push({
      rowType: 'price',
      rowLabel: this.transloco.translate(this.translationPath + 'column-cost-unit-price'),
      plan: this.plan.monthlyPrice,
      //datasources: this.pricingAddons.find(a => a.id === 'datasource').monthlyPrice,
      accounts: this.pricingAddons.find(a => a.id === 'account').monthlyPrice,
      locations: this.pricingAddons.find(a => a.id === 'location').monthlyPrice,
      users: this.pricingAddons.find(a => a.id === 'member').monthlyPrice,
      spreadsheets: this.pricingAddons.find(a => a.id === 'spreadsheet').monthlyPrice
    });

    this.costBreakdownData.push({
      rowType: 'quantity',
      rowLabel: this.transloco.translate(this.translationPath + 'column-cost-quantity'),
      plan: 1,
      //datasources: this.planAddons.dataSources,
      accounts: this.planAddons.accounts,
      locations: this.planAddons.businessLocations,
      users: this.planAddons.members,
      spreadsheets: this.planAddons.spreadsheets
    });

    this.costBreakdownData.push({
      rowType: 'total',
      rowLabel: this.transloco.translate(this.translationPath + 'column-cost-totals'),
      plan: this.costBreakdownData[2].plan * this.costBreakdownData[1].plan,
      //datasources: this.costBreakdownData[2].datasources * this.costBreakdownData[1].datasources,
      accounts: this.costBreakdownData[2].accounts * this.costBreakdownData[1].accounts,
      locations: this.costBreakdownData[2].locations * this.costBreakdownData[1].locations,
      users: this.costBreakdownData[2].users * this.costBreakdownData[1].users,
      spreadsheets: this.costBreakdownData[2].spreadsheets * this.costBreakdownData[1].spreadsheets
    });

    this.costBreakdown = new MatTableDataSource(this.costBreakdownData);

    this.grandTotal =
      this.costBreakdownData[3].plan +
      //this.costBreakdownData[3].datasources +
      this.costBreakdownData[3].accounts +
      this.costBreakdownData[3].locations +
      this.costBreakdownData[3].users +
      this.costBreakdownData[3].spreadsheets;
  }

}
