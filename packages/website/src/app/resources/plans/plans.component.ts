import {Component, OnInit} from '@angular/core';
import {FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators} from '@angular/forms';
import {Select, Store} from '@ngxs/store';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {combineLatest, Observable, of} from 'rxjs';
import {OrganizationModel, SubscriptionPlan} from '@pma/shared/types/organization';
import {BaseComponent} from '@shared/components/base/base.component';
import {catchError, distinctUntilChanged, filter, switchMap, takeUntil, tap} from 'rxjs/operators';
import {FetchPricingInfo} from '@store/app/app.actions';
import {AppStatePricingModel} from '@store/app/app.state';
import {
  ChangeOrganizationBillingCode,
  ChangePlanAndExtendTrial,
  RemoveSQLDatabase,
} from '@store/organizations/organizations.actions';
import {MatDialog} from '@angular/material/dialog';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {PromptDialogComponent} from '@shared/components/prompt-dialog/prompt-dialog.component';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';
import {ActivatedRoute, Router} from '@angular/router';
import {calculateBillingEstimate} from '@pma/shared/utils/billing/billing';
import {MatTableDataSource} from '@angular/material/table';
import {UserModel} from '@pma/shared/types/user';
import {BillingService} from '@core/services/billing/billing.service';

interface PlanInfo {
  plan: SubscriptionPlan;
  code: string;
  codeMonthly: string;
  isYearly: boolean;
  level: number;
}

interface SubscriptionPlanExtended extends SubscriptionPlan {
  spreadsheets: number;
  level: number;
}

@Component({
  selector: 'app-plans',
  templateUrl: './plans.component.html',
  styleUrls: ['./plans.component.scss'],
})
export class PlansComponent extends BaseComponent implements OnInit {
  @Select(state => state.auth.user) user$: Observable<UserModel>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.app.isIframe) isIframe$: Observable<boolean>;
  @Select(state => state.app.pricing) pricing$: Observable<AppStatePricingModel>;

  translationPathRoot = 'organizations.organization.billing.';
  translationPath = 'organizations.organization.billing.explain.';

  user: UserModel;
  organization: OrganizationModel;
  accountEmail = '';

  plans: SubscriptionPlanExtended[];
  plansFiltered: SubscriptionPlanExtended[];
  plansFilter = 'all';

  planCurrent: PlanInfo = {
    plan: null,
    code: '',
    codeMonthly: '',
    isYearly: false,
    level: 0,
  };

  pricingAddons: any[];
  priceAddonSpreadsheet = 49.95;
  priceAddonAccount = 9.95;
  priceAddonUser = 4.95;
  priceAddonLocation = 0.95;
  isYearly = false;

  form: FormGroup;
  isBillingRoute: boolean;

  // Cost estimator, can be iframed

  pricing: AppStatePricingModel;

  estimatorUsers = 1;
  estimatorUsersDrag = 1;
  estimatorUsersMax = 50;
  estimatorUsersMin = 1;

  estimatorAccounts = 1;
  estimatorAccountsDrag = 1;
  estimatorAccountsMax = 120;
  estimatorAccountsMin = 1;

  estimatorLocations = 0;
  estimatorLocationsDrag = 0;
  estimatorLocationsMax = 1200;
  estimatorLocationsMin = 0;

  isIntegrationSpreadsheets = false;
  isIntegrationSql = false;

  estimateDataSource: MatTableDataSource<any>;
  estimateColumns: string[] = ['rowLabel', 'plan', 'accounts', 'locations', 'users', 'spreadsheets', 'total'];

  trialExtendedCountMax = 1;

  constructor(
    private store: Store,
    private snackBar: MatSnackBar,
    private transloco: TranslocoService,
    private dialog: MatDialog,
    private router: Router,
    private activatedRoute: ActivatedRoute,
    public billingService: BillingService
  ) {
    super();
  }

  ngOnInit(): void {
    this.updateCurrentOnChange();
    this.store.dispatch(FetchPricingInfo);

    this.isBillingRoute = this.router.url.indexOf('/billing') > -1;

    // Form for pause/resume subscription

    this.form = new FormGroup(
      {
        email: new FormControl(null, {validators: [Validators.required]}),
      },
      {validators: this.formCancelValidator.bind(this)}
    );
  }

  formCancelValidator: ValidatorFn = (control: FormGroup): ValidationErrors | null => {
    const fieldEmail = control.get('email');

    if (this.accountEmail === '' || fieldEmail.value !== this.accountEmail) {
      return {error: 'Error'};
    } else {
      return null;
    }
  };

  setPlan() {
    this.planCurrent.plan = this.plans.find(
      p => [p.monthlyCode, p.yearlyCode].indexOf(this.organization.billing.planCode) > -1
    );
    this.planCurrent.code = this.organization.billing.planCode;
    this.setPlanProperties();
    this.setAddonPricing();
  }

  setPlanProperties() {
    // Set plan-level and monthly plan-code for easy comparison of plans

    this.planCurrent.level = this.getPlanLevel(this.planCurrent.plan);
    this.planCurrent.codeMonthly = this.planCurrent.code.split('-')[0];
    this.planCurrent.isYearly = this.planCurrent.code.indexOf('YRLY') > -1;
    // console.log('Current plan:', this.planCurrent.plan, this.planCurrent.code, this.planCurrent.codeMonthly, this.planCurrent.level);
  }

  getMonthlyPrice(plan: SubscriptionPlan): string {
    if (this.isYearly) {
      return (plan.yearlyPrice / 12).toFixed(2);
    }
    return plan.monthlyPrice.toFixed(2);
  }

  getPeriodPrice(plan: SubscriptionPlan): string {
    if (this.isYearly) {
      return plan.yearlyPrice.toFixed(2);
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

    switch (plan.id) {
      case 'volume':
        level = 0;
        break;
      case 'business':
        level = 1;
        break;
      case 'pro':
        level = 2;
        break;
      case 'agency':
        level = 3;
        break;
      case 'enterprise':
        level = 4;
        break;
    }

    return level;
  }

  getQuote(contactUs: string, contactTelephone: string) {
    this.dialog.open(PromptDialogComponent, {
      panelClass: 'app-error-dialog',
      data: {
        title: 'information',
        content: contactUs + ' ' + contactTelephone,
      },
    });
  }

  canChangePlan(): boolean {
    if (this.organization && (this.organization.billing.isActive || this.canExtendTrial())) {
      return true;
    }

    return false;
  }

  canExtendTrial(): boolean {
    if (
      this.organization &&
      this.organization.billing.status === 'trial_expired' &&
      (!this.organization.billing.trialExtendedCount ||
        this.organization.billing.trialExtendedCount < this.trialExtendedCountMax)
    ) {
      return true;
    }

    return false;
  }

  changePlan(plan: SubscriptionPlan, title: string, message: string = '') {
    // Get new plan code/period

    const planCodeNew = this.isYearly ? plan.yearlyCode : plan.monthlyCode;
    const planPeriod = this.isYearly ? 'yearly' : 'monthly';

    // Translate new plan name

    const planTitle = this.transloco.translate(this.translationPathRoot + 'planCode.' + planCodeNew);
    const planTitlePeriod = this.transloco.translate(this.translationPathRoot + planPeriod);
    title = title + '  ' + planTitle + ' (' + planTitlePeriod + ') ?';

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => {
          const actions = [];

          if (this.canExtendTrial()) {
            // Change the plan and extend trial for a subscription with status 'trial_expired'
            actions.push(new ChangePlanAndExtendTrial(planCodeNew));
          } else {
            // Change the plan for an active subscription
            actions.push(new ChangeOrganizationBillingCode(planCodeNew));
          }

          // Remove SQL database when downgrading from Enterprise plan
          if (this.planCurrent.code.indexOf('ENT') > -1) {
            actions.push(new RemoveSQLDatabase());
          }

          return this.store.dispatch(actions);
        }),
        tap(() => {
          console.log('Plan updated:', planCodeNew);
          this.planCurrent.plan = plan;
          this.planCurrent.code = planCodeNew;
          this.setPlanProperties();

          // Notify user of change
          const messageNotify = this.transloco.translate(this.translationPathRoot + 'subscriptionUpdated');
          this.snackBar.open(messageNotify, null, {
            duration: 5000,
          });
        }),
        catchError(this.handleError.bind(this)),
        tap(() => dialogRef.close()),
        takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
      )
      .subscribe();

    // Redirect to billing page
    dialogRef
      .afterClosed()
      .pipe(
        tap(() => {
          this.router.navigate(['organizations', this.organization.id, 'billing']);
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  getPlanCodeFromId(planId: string) {
    // Get plan code for transloco
    let planCode = 'CART';

    if (this.plans) {
      const plan = this.plans.find(p => p.id === planId);
      if (plan) {
        planCode = plan.monthlyCode;
      }
    }

    return planCode;
  }

  changeIsYearly() {
    this.setAddonPricing();
    this.estimatorChange();
  }

  setAddonPricing() {
    // Set addon pricing, the account addon to use depends on the plan
    let accountAddonId = 'accountCart';

    if (this.plansFilter === 'all') {
      // Show relevant pricing for current organization plan, otherwise show alacarte pricing to be clear
      if (this.planCurrent.plan) {
        accountAddonId = this.planCurrent.plan.accountAddonId;
      }
    } else {
      const plan = this.plans.find(p => p.id === this.plansFilter);
      if (plan) {
        accountAddonId = plan.accountAddonId;
      }
    }

    const addonSpreadsheet = this.pricingAddons.find(a => a.id === 'spreadsheets');
    const addonAccount = this.pricingAddons.find(a => a.id === accountAddonId);
    const addonUser = this.pricingAddons.find(a => a.id === 'member');
    const addonLocation = this.pricingAddons.find(a => a.id === 'location');

    this.priceAddonSpreadsheet = this.isYearly ? addonSpreadsheet.yearlyPrice / 12 : addonSpreadsheet.monthlyPrice;
    this.priceAddonAccount = this.isYearly ? addonAccount.yearlyPrice / 12 : addonAccount.monthlyPrice;
    this.priceAddonUser = this.isYearly ? addonUser.yearlyPrice / 12 : addonUser.monthlyPrice;
    this.priceAddonLocation = this.isYearly ? addonLocation.yearlyPrice / 12 : addonLocation.monthlyPrice;
  }

  private updateCurrentOnChange() {
    // Handle route to show all plans or a specific plan
    this.activatedRoute.paramMap
      .pipe(
        tap(params => {
          if (params.has('id')) {
            this.plansFilter = params.get('id');

            if (this.plans) {
              this.filterPlans();
              this.setAddonPricing();
            }
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Current user
    this.user$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((user: UserModel) => {
          this.user = user;
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Organization (available when user is logged in)
    this.organization$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((organization: OrganizationModel) => {
          this.organization = organization;

          // Get subscription owner email

          if (organization.usersData) {
            for (const userData of organization.usersData) {
              if (organization.users[userData.uid] === 'owner') {
                this.accountEmail = userData.email;
              }
            }
          }

          // Set current plan info

          if (this.plans) {
            this.setPlan();
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Pricing
    this.pricing$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((pricing: AppStatePricingModel) => {
          // Plans info
          this.pricing = pricing;
          this.pricingAddons = Array.from(pricing.addons);
          this.plans = [];

          pricing.plans.forEach(plan => {
            const spreadsheets = plan.id === 'agency' || plan.id === 'enterprise' ? 1 : 0;
            this.plans.push({
              ...plan,
              spreadsheets,
              level: 0,
            });
          });

          // Set plan level numbers to allow easy comparison of current planCode
          this.plans.forEach(plan => {
            plan.level = this.getPlanLevel(plan);
          });

          // Show all plans or an individual plan
          this.filterPlans();

          // Set current plan info
          if (this.organization) {
            this.setPlan();
          }

          // Set addon pricing
          this.setAddonPricing();

          // Estimate costs
          this.estimatorChange();
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  filterPlans() {
    this.plansFiltered = this.plans.filter(p => this.plansFilter === 'all' || this.plansFilter === p.id);
  }

  private handleError(e: Error) {
    this.snackBar.open(e.message, null, {
      panelClass: 'color-background-warn',
      duration: 5000,
    });

    return of(e);
  }

  estimatorLocationsInput(event) {
    this.estimatorLocationsDrag = event.value;
  }

  estimatorAccountsInput(event) {
    this.estimatorAccountsDrag = event.value;
  }

  estimatorUsersInput(event) {
    this.estimatorAccountsInput = event.value;
  }

  estimatorChange() {
    // console.log('Estimate cost ...');

    const estimateInput = {
      planIsYearly: this.isYearly,
      users: this.estimatorUsers,
      accounts: this.estimatorAccounts,
      locations: this.estimatorLocations,
      spreadsheet: this.isIntegrationSpreadsheets,
      sql: this.isIntegrationSql,
    };

    if (this.pricing) {
      // Exclude Enterprise from estimates
      const estimates = calculateBillingEstimate(estimateInput, this.pricing).filter(e => e.planCode !== 'ENT');
      // console.log('Estimates raw:', estimates);

      // Transform each plan estimate into a single row to compare cost of different plans
      const rowIndexHeader = 0;
      const rowIndexTotals = 3;
      let rowCostLeastIndex = -1;
      let rowCostLeast = 100000;
      const estimateRows = [];

      estimates.forEach((estimate, index) => {
        // Reuse totals row for each plan's estimate, changing the row label to the plan name
        const rowHeader = estimate.costBreakdownData[rowIndexHeader];
        const rowTotals = estimate.costBreakdownData[rowIndexTotals];

        if (index === 0) {
          rowHeader.rowLabel = this.transloco.translate(this.translationPath + 'titlePlanName');
          rowHeader.plan = '';
          rowHeader.accounts = this.transloco.translate(this.translationPath + rowHeader.accounts);
          rowHeader.locations = this.transloco.translate(this.translationPath + rowHeader.locations);
          rowHeader.users = this.transloco.translate(this.translationPath + rowHeader.users);
          rowHeader.spreadsheets = this.transloco.translate(this.translationPath + rowHeader.spreadsheets);
          rowHeader.total = this.transloco.translate(this.translationPath + 'columnTotal');
          estimateRows.push(rowHeader);
        }

        rowTotals.addonAccountPrice = estimate.addonAccountPrice;
        rowTotals.addonLocationPrice = estimate.addonLocationPrice;
        rowTotals.rowLabel = this.transloco.translate(this.translationPathRoot + 'planCode.' + estimate.planCode);
        rowTotals.total = estimate.totals.totalGrand;
        rowTotals.isLeastCost = false;
        estimateRows.push(rowTotals);

        // Set plan with least cost
        if (rowTotals.total < rowCostLeast) {
          rowCostLeast = rowTotals.total;
          rowCostLeastIndex = index;
        }
      });

      // Set table data
      estimateRows[rowCostLeastIndex + 1].isLeastCost = true;
      // console.log('Estimates adapted:', estimateRows);
      this.estimateDataSource = new MatTableDataSource(estimateRows);
    }
  }
}
