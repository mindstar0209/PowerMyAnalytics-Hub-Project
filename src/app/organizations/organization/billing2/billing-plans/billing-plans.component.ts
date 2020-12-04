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
import {CancelPlan,} from '@store/organizations/organizations.actions';
import {MatDialog} from '@angular/material/dialog';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';
import {ChangeOrganizationBillingCode} from '@store/organizations/organizations.actions';

interface BreakdownData {
  connector: string;
  accounts: number;
  locations: number;
}

@Component({
  selector: 'app-billing-plans',
  templateUrl: './billing-plans.component.html',
  styleUrls: ['./billing-plans.component.scss']
})
export class BillingPlansComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.app.pricing) pricing$: Observable<AppStatePricingModel>;

  translationPath = 'organizations.organization.billing.explain.';

  plans: any[];
  planCurrent: any;
  planCurrentCode: string = '';
  planCurrentCodeMonthly: string = '';
  planCurrentCodeSuffix: string = '';
  planCurrentLevel = 0;
  isYearly = false;

  pricingAddons: any[];
  pricingAddonSpreadsheet: any = {};
  

  dataSources: string[] = [];
  dataSourceBreadkdownData: any[] = [];
  dataSourceBreakdown: MatTableDataSource<BreakdownData>;
  dataSourceBreakdownColumns: string[] = ['connector', 'accounts', 'businessLocations'];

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

  private updateCurrentOnChange() {
    combineLatest([this.pricing$, this.organization$]).pipe(
      filter(all => all.every(a => Boolean(a))),
      tap(([pricing, organization]) => {
        console.log('Pricing:', pricing);

        // Plans, mock spreadsheet info and exclude enterprise for now

        this.plans = [];
        
        pricing.plans
          .filter(plan => plan.id != 'xxx') //!= 'volume');
          .forEach(plan => {
            const spreadsheets = (plan.id === 'agency' || plan.id === 'enterprise') ? 1 : 0;
            this.plans.push({
              ...plan,
              spreadsheets: spreadsheets,
              level: 0
            })
          })

        // Add enterprise plan. TODO: Remove when it has been added to Firestore
        
        this.plans.push({
          accounts: 100,
          businessLocations: 1000,
          id: "enterprise",
          monthlyCode: "ENT",
          monthlyPrice: 9.95,
          yearlyCode: "ENT-YRLY",
          yearlyPrice: 99.5,
          spreadsheets: 1,
          level: 4
        });

        // Set plan levels to make easy comparison of current planCode

        this.plans.forEach(plan => {
          plan.level = this.getPlanLevel(plan);
        });

        console.log('Plans modified:', this.plans);

        // Set current plan

        this.planCurrent = this.plans.find(p => [p.monthlyCode, p.yearlyCode].indexOf(organization.billing.planCode) > -1);
        this.planCurrentCode = organization.billing.planCode;
        this.setPlanProperties();

        // TODO: Remove this addon when it has been added to Firestore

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

        this.pricingAddonSpreadsheet = this.pricingAddons.find(a => a.id === 'spreadsheet');
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  setPlanProperties() {
    // Set plan level and plan-code prefix and suffix for easy comparison of plans

    this.planCurrentLevel = this.getPlanLevel(this.planCurrent);

    const planCodeParts = this.planCurrentCode.split('-');
    this.planCurrentCodeMonthly = planCodeParts[0];
    this.planCurrentCodeSuffix = '';

    if (planCodeParts.length > 1) {
      this.planCurrentCodeSuffix = planCodeParts[1];
    }

    console.log('Current plan:', this.planCurrent, this.planCurrentCode, this.planCurrentLevel, this.planCurrentCodeMonthly, this.planCurrentCodeSuffix);
  }

  getMonthlyPrice(plan: SubscriptionPlan): string {
    if (this.isYearly) {
      return (plan.yearlyPrice / 12).toFixed(2);
    }
    return plan.monthlyPrice.toFixed(2);
  }

  getPlanCode(plan: SubscriptionPlan) {
    if (this.isYearly) {
      return plan.yearlyCode;
    }
    return plan.monthlyCode;
  }

  getPlanLevel(plan: SubscriptionPlan) {
    let level = 0; // 0 - volume, 1 = business, 2 = pro, 3 = agency, 4 = enterprise

    switch(plan.id) {
      case 'volume': level = 0; break;
      case 'business': level = 1; break;
      case 'pro': level = 2; break;
      case 'agency': level = 3; break;
      case 'enterprise': level = 4; break;
    }

    return level;
  }

  getQuote() {
  }

  private handleCancelPlanError(e: Error) {
    this.snackBar.open(e.message, null, {
      panelClass: 'danger-background',
      duration: 5000
    });

    return of(e);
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
  
  changePlan(plan: SubscriptionPlan, title: string, message: string = '') {
    // Get new plan code/period

    const planCodeNew = this.isYearly ? plan.yearlyCode : plan.monthlyCode;
    const planPeriod = this.isYearly ? 'yearly' : 'monthly';

    // Translate new plan name

    const translationPathRoot = 'organizations.organization.billing.';
    const planTitle = this.transloco.translate(translationPathRoot + 'planCode.' + planCodeNew);
    const planTitlePeriod = this.transloco.translate(translationPathRoot + planPeriod);
    title = title + '  ' + planTitle + ' (' + planTitlePeriod + ') ?';

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    const sub = dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new ChangeOrganizationBillingCode(planCodeNew))),
      tap(console.log),
      tap(() => dialogRef.close()),
      catchError(this.handleCancelPlanError.bind(this)),
      tap(() => {
        // Success
        
        console.log('Plan updated:', planCodeNew);
        this.planCurrent = plan;
        this.planCurrentCode = planCodeNew;
        this.setPlanProperties();
        
        dialogRef.close();

        // Notify user of lag to update the next payment amount

        const translationPathPlan = translationPathRoot + 'nextPaymentUpdate';
        const message = this.transloco.translate(translationPathPlan);

        this.snackBar.open(message, null, {
          panelClass: 'danger-background',
          duration: 5000
        });
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    dialogRef.afterClosed().pipe(
      tap(() => sub.unsubscribe()),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }
}
