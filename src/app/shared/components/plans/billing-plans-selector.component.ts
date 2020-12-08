import {Component, OnInit} from '@angular/core';
import {FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators} from '@angular/forms';
import {Select, Store} from '@ngxs/store';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {combineLatest, Observable, of} from 'rxjs';
import {OrganizationModel, SubscriptionPlan} from '@sharedRoot/types/organization';
import {BaseComponent} from '@shared/components/base/base.component';
import {catchError, filter, switchMap, takeUntil, tap, distinctUntilChanged} from 'rxjs/operators';
import {FetchPricingInfo} from '@store/app/app.actions';
import {AppStatePricingModel} from '@store/app/app.state';
//import {CancelPlan, PauseTogglePlan} from '@store/organizations/organizations.actions'; // TODO: Uncomment after merge
import {CancelPlan} from '@store/organizations/organizations.actions';
import {MatDialog} from '@angular/material/dialog';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';
import {ChangeOrganizationBillingCode} from '@store/organizations/organizations.actions';


@Component({
  selector: 'app-billing-plans-selector',
  templateUrl: './billing-plans-selector.component.html',
  styleUrls: ['./billing-plans-selector.component.scss']
})
export class BillingPlansSelectorComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.app.pricing) pricing$: Observable<AppStatePricingModel>;

  translationPathRoot = 'organizations.organization.billing.';
  
  organization: OrganizationModel;
  accountEmail = '';

  plans: any[];
  planCurrent: any;
  planCurrentCode: string = '';
  planCurrentCodeMonthly: string = '';
  planCurrentCodeSuffix: string = '';
  planCurrentLevel = 0;
  
  pricingAddons: any[];
  priceAddonSpreadsheet = 49.95;
  priceAddonAccount = 9.95;
  priceAddonUser = 4.95;
  priceAddonLocation = 0.95;
  isYearly = false;

  telephone = '18557144040';
  telephoneFormatted = '+1 (855) 714-4040';

  form: FormGroup;


  constructor(private store: Store,
              private snackBar: MatSnackBar,
              private transloco: TranslocoService,
              private dialog: MatDialog) {
    super();
  }

  ngOnInit(): void {
    this.updateCurrentOnChange();
    this.store.dispatch(FetchPricingInfo);

    // Form pause/resume subscription

    this.form = new FormGroup({
        email: new FormControl(null, {validators: [Validators.required] })
      },
      { validators: this.formCancelValidator.bind(this) });
  }

  formCancelValidator: ValidatorFn = (control: FormGroup): ValidationErrors | null => {
    const fieldEmail = control.get('email');

    if (this.accountEmail == '' || fieldEmail.value != this.accountEmail) {
      return { error: 'Error' };
    }
    else {
      return null;
    }
  }

  private updateCurrentOnChange() {
    // Organization (available when user is logged in)

    this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      tap((organization: OrganizationModel) => {
        console.log('Organization:', organization);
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
    ).subscribe();

    // Pringing

    this.pricing$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      tap((pricing: AppStatePricingModel) => {
        console.log('Pricing:', pricing);

        // Plans: Mock spreadsheet info and exclude some plans for now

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
          });

        console.log('Plans: ', this.plans);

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

        // Set addon pricing
        // TODO: Remove the spreadsheet addon when it has been added to Firestore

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
          yearlyPrice: 49.95 * 10
        });

        this.priceAddonSpreadsheet = this.pricingAddons.find(a => a.id === 'spreadsheet').monthlyPrice;
        this.priceAddonAccount = this.pricingAddons.find(a => a.id === 'account').monthlyPrice;
        this.priceAddonUser = this.pricingAddons.find(a => a.id === 'member').monthlyPrice;
        this.priceAddonLocation = this.pricingAddons.find(a => a.id === 'location').monthlyPrice;

        // Set current plan info

        if (this.organization) {
          this.setPlan();
        }
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  setPlan() {
    this.planCurrent = this.plans.find(p => [p.monthlyCode, p.yearlyCode].indexOf(this.organization.billing.planCode) > -1);
    this.planCurrentCode = this.organization.billing.planCode;
    this.setPlanProperties();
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

    switch (plan.id) {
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
  
  changePlan(plan: SubscriptionPlan, title: string, message: string = '') {
    // Get new plan code/period

    const planCodeNew = this.isYearly ? plan.yearlyCode : plan.monthlyCode;
    const planPeriod = this.isYearly ? 'yearly' : 'monthly';

    // Translate new plan name

    const planTitle = this.transloco.translate(this.translationPathRoot + 'planCode.' + planCodeNew);
    const planTitlePeriod = this.transloco.translate(this.translationPathRoot + planPeriod);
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
        
        dialogRef.close();
        this.form.reset();

        console.log('Plan updated:', planCodeNew);
        this.planCurrent = plan;
        this.planCurrentCode = planCodeNew;
        this.setPlanProperties();
        
        // Notify user of change

        const translationPathPlan = this.translationPathRoot + 'subscriptionUpdated';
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

  pauseTogglePlan(billingStatus: string, title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    const sub = dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() =>  this.store.dispatch(CancelPlan)), // TODO: After merge master, change to PauseTogglePlan
      tap(console.log),
      tap(() => dialogRef.close()),
      catchError(this.handleCancelPlanError.bind(this)),
      tap(() => {
        // Success

        dialogRef.close();
        this.form.reset();
        
        // Notify user of change

        const translationKey = billingStatus === 'paused' ? 'subscriptionResumed' : 'subscriptionPaused';
        const translationPathPlan = this.translationPathRoot + translationKey;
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

  private handleCancelPlanError(e: Error) {
    this.snackBar.open(e.message, null, {
      panelClass: 'danger-background',
      duration: 5000
    });

    return of(e);
  }
}
