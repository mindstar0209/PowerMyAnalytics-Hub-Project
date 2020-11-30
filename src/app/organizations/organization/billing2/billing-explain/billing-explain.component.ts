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
import {Dictionary} from '../../../../../../shared/interfaces/dictionary.interface';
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

  dataSources: string[] = [];
  dataSourceBreadkdownData: any[] = [];
  dataSourceBreakdown: MatTableDataSource<BreakdownData>;
  dataSourceBreakdownColumns: string[] = ['connector', 'accounts', 'businessLocations'];
  
  planLimits = { accounts: 0, businessLocations: 0, members: 0, dataSources: 0 };
  planAddons = { accounts: 0, businessLocations: 0, members: 0, dataSources: 0 };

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
        console.log('Pricing plans:', pricing);
        console.log('Org users :', organization.usersData);

        // Datasource breakdown

        this.getUsageBreakdown(organization);
        this.dataSourceBreakdown = new MatTableDataSource(this.dataSourceBreadkdownData);
        console.log('Beakdown data:', this.dataSourceBreadkdownData);

        // Plan usage

        const plan = pricing.plans.find(p => [p.monthlyCode, p.yearlyCode].indexOf(organization.billing.planCode) > -1);
        console.log('Pricing plan (org):', organization.billing.planCode, plan);

        if (plan) {
          this.planLimits = {
            accounts: plan.accounts,
            businessLocations: plan.businessLocations,
            members: plan.members || -1,
            dataSources: plan.dataSources || -1,
          };

          if (this.planLimits.accounts == 0) { this.planLimits.accounts = 1; };
          if (this.planLimits.businessLocations == 0) { this.planLimits.businessLocations = 1; };

          this.planAddons = {
            accounts: 0,
            businessLocations: 0,
            members: 0,
            dataSources: 0
          };

          this.planAddons.members = (this.planLimits.members === -1) ? 0 : organization.usersData.length - this.planLimits.members;
          this.planAddons.dataSources = (this.planLimits.dataSources === -1) ? 0 : this.dataSourceBreadkdownData.length - this.planLimits.dataSources;

          this.dataSourceBreadkdownData.forEach(breakdown => {
            this.planAddons.accounts += Math.max(0, breakdown.accounts - this.planLimits.accounts);
            this.planAddons.businessLocations += Math.max(0, breakdown.businessLocations - this.planLimits.businessLocations);
          });

          console.log('planLimits, planAddons:', this.planLimits, this.planAddons);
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

    this.dataSources = Object.keys(data);
  }

  cancelPlan(title: string, message: string) {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    const sub = dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new CancelPlan())),
      tap(console.log),
      tap(() => dialogRef.close()),
      catchError(this.handleCancelPlanError.bind(this)),
      tap(() => dialogRef.close()),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    dialogRef.afterClosed().pipe(
      tap(() => sub.unsubscribe()),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  private handleCancelPlanError(e: Error) {
    this.snackBar.open(e.message, null, {
      panelClass: 'danger-background',
      duration: 5000
    });

    return of(e);
  }
}
