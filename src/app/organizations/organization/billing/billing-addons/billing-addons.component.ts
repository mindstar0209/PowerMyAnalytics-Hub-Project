import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {combineLatest, Observable} from 'rxjs';
import {OrganizationModel, SubscriptionPlan} from '../../../../../../shared/types/organization';
import {BaseComponent} from '@shared/components/base/base.component';
import {MatTableDataSource} from '@angular/material/table';
import {filter, takeUntil, tap} from 'rxjs/operators';
import {FetchPricingInfo} from '@store/app/app.actions';
import {AppStatePricingModel} from '@store/app/app.state';
import {ModifyAddonQuantity} from '@store/organizations/organizations.actions';
import {Dictionary} from '../../../../../../shared/interfaces/dictionary.interface';
import {ChangeBillingPlanComponent} from '../billing-management/change-billing-plan/change-billing-plan.component';
import {MatDialog} from '@angular/material/dialog';

interface AddonData {
  id: string;
  count: number;
  limit: number;
  planLimit: number;
  usage: number;
}

@Component({
  selector: 'app-billing-addons',
  templateUrl: './billing-addons.component.html',
  styleUrls: ['./billing-addons.component.scss']
})
export class BillingAddonsComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.app.pricing) pricing$: Observable<AppStatePricingModel>;

  displayedColumns: string[] = ['title', 'planLimit', 'count', 'limit'];
  dataSource: MatTableDataSource<AddonData>;


  constructor(private store: Store,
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
    this.store.dispatch(new ModifyAddonQuantity(addon.id, quantity))
  }

  private updateCurrentOnChange() {
    combineLatest([this.pricing$, this.organization$]).pipe(
      filter(all => all.every(a => Boolean(a))),
      tap(([pricing, organization]) => {
        const planLimits = {member: 0, account: 0, location: 0};
        const limits = {member: 0, account: 0, location: 0};
        const add = (p: SubscriptionPlan, to: any, amount = 1) => {
          to.account += p.accounts * amount;
          to.member += p.members * amount;
          to.location += (p.businessLocations || 0) * (amount || 0);
        };
        const plan = pricing.plans.find(p => [p.monthlyCode, p.yearlyCode].indexOf(organization.billing.planCode) > -1);
        if (plan) {
          add(plan, planLimits);
          add(plan, limits);
        }
        const billingAddons = organization.billing.addons;
        pricing.addons.forEach(p => add(p, limits, billingAddons ? billingAddons[p.id] || 0 : 0));

        const usage = this.getUsage(organization);

        const addons = Object.entries(limits).map(([k, v]) => ({
          id: k,
          count: organization.billing.addons[k],
          usage: usage[k],
          limit: v,
          planLimit: planLimits[k]
        }));
        this.dataSource = new MatTableDataSource(addons);
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  private getUsage(org: OrganizationModel) {
    let locations = 0;
    const dataSources: Dictionary<number> = {};
    for (const con of org.connections.values()) {
      for (const [connector, usage] of Object.entries(con.usage)) {
        if (!(connector in dataSources)) {
          dataSources[connector] = 0;
        }
        if (connector !== 'google_mybusiness') {
          dataSources[connector] += Object.keys(usage as any).length;
        } else {
          locations += Object.keys(usage as any).length
        }
      }
    }
    const connectors = Object.keys(dataSources).length;
    const accounts = Math.max(0, ...Object.values(dataSources));

    return {
      account: Math.max(accounts, connectors),
      member: Object.keys(org.users).length,
      location: locations,
    }
  }

  changePlan() {
    this.dialog.open(ChangeBillingPlanComponent);
  }
}
