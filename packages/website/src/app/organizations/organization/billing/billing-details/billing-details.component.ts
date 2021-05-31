import {Component, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable, of} from 'rxjs';
import {catchError, distinctUntilChanged, filter, map, switchMap, takeUntil, tap} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {UserModel} from '@pma/shared/types/user';
import {OrganizationModel, OrganizationModelBilling, OrganizationBillingDetails} from '@pma/shared/types/organization';
import {UpdateOrganizationBillingDetails} from '@store/organizations/organizations.actions';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {FetchOrganizationBillingUrl, ReactivateSubscription, RemovePaymentMethod, CollectInvoices} from '@store/organizations/organizations.actions';
import {DomSanitizer, SafeUrl} from '@angular/platform-browser';
import {MatDialog} from '@angular/material/dialog';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';
import {toShortISO} from '@pma/shared/utils/date/date';

@Component({
  selector: 'app-billing-details',
  templateUrl: './billing-details.component.html',
  styleUrls: ['./billing-details.component.scss']
})
export class BillingDetailsComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.organizations.billingUrl) billingUrl$: Observable<string>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  form: FormGroup = new FormGroup({});
  fields = ['companyName', 'streetAddress', 'city', 'state', 'country', 'zip', 'phoneNumber', 'VAT', 'customerDisplayName'];

  sanitizedBillingUrl$: Observable<SafeUrl>;
  translationPathRoot = 'organizations.organization.billing.details.';

  constructor(private router: Router,
              private route: ActivatedRoute,
              private store: Store,
              private sanitizer: DomSanitizer,
              private snackBar: MatSnackBar,
              private dialog: MatDialog,
              private transloco: TranslocoService) {
    super();

    // Billing address form

    this.fields.forEach(field => {
      this.form.registerControl(field, new FormControl('', [Validators.maxLength(200)]));
    });
  }

  ngOnInit() {
    // Billing address form

    this.organization$.pipe(
      filter(Boolean),
      map((organization: OrganizationModel) => organization.details),
      distinctUntilChanged(),
      tap(details => {
        if (!details) {
          this.form.reset();
        } else {
          // console.log('Billing details:', details);
          this.form.patchValue(details);
        }
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Billing payment

    this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      tap((organization: OrganizationModel) => {
        this.store.dispatch(new FetchOrganizationBillingUrl());
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    this.sanitizedBillingUrl$ = this.billingUrl$.pipe(
      distinctUntilChanged(),
      filter(Boolean),
      map((url: string) => {
        // console.log('Billing URL:', url);
        return this.sanitizer.bypassSecurityTrustResourceUrl(url);
      })
    );
  }

  isDisabled(value: any, details: OrganizationBillingDetails) {
    if (!this.form.valid) {
      return true;
    }
    if (!details) {
      return false;
    }
    for (const k of Object.keys(value)) {
      if (value[k] !== details[k]) {
        return false;
      }
    }
    return true;
  }

  save() {
    this.store.dispatch(new UpdateOrganizationBillingDetails(this.form.value as OrganizationBillingDetails));
  }

  isBillingExpired(billing: OrganizationModelBilling) {
    return ['expired', 'trial_expired'].indexOf(billing.status) > -1;
  }

  isBillingUnpaid(billing: OrganizationModelBilling) {
    return ['dunning', 'unpaid'].indexOf(billing.status) > -1;
  }

  isBillingCancelled(billing: OrganizationModelBilling) {
    return ['cancelled', 'cancelled_from_dunning'].indexOf(billing.status) > -1;
  }

  canReactivate(organization: OrganizationModel): boolean {
    if (!this.isBillingCancelled(organization.billing)) {
      return false;
    }

    // A cancelled subscription can be reactivated when it was 'live' and a payment method exists
    if (organization.billing.paymentMethod) {
      return true;
    }

    // A cancelled subscription can be reactivated when it was cancelled during 'trial'
    if (organization.billing.lastBilling.date && toShortISO(organization.billing.lastBilling.date) === toShortISO(organization.createdAt)) {
      return true;
    }

    return false;
  }

  navigateBillingExplain() {
    // console.log('Route parent:', this.route.parent.parent.url);
    this.router.navigate(['explain'], {relativeTo: this.route.parent.parent});
  }

  removePaymentMethod(title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(RemovePaymentMethod)),
      tap(() => {
        // Notify user of change
        const messageNotify = this.transloco.translate(this.translationPathRoot + 'paymentMethodRemoved');
        this.snackBar.open(messageNotify, null, {
          duration: 5000
        });

        this.form.reset();

        // Update billing iFrame
        this.store.dispatch(FetchOrganizationBillingUrl);
      }),
      catchError(this.handleError.bind(this)),
      tap(() => dialogRef.close()),
      takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
    ).subscribe();
  }

  collectInvoices(title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(CollectInvoices)),
      tap(() => {
        // Notify user of attempt to collect invoices
        const messageNotify = this.transloco.translate(this.translationPathRoot + 'collectInvoicesMessage');
        this.snackBar.open(messageNotify, null, {
          duration: 5000
        });
      }),
      catchError(this.handleError.bind(this)),
      tap(() => dialogRef.close()),
      takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
    ).subscribe();
  }

  reactivateSubscription(title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(ReactivateSubscription)),
      tap(() => {
        // Notify user of change
        const messageNotify = this.transloco.translate(this.translationPathRoot + 'reactivated');
        this.snackBar.open(messageNotify, null, {
          duration: 5000
        });

        this.form.reset();
      }),
      catchError(this.handleError.bind(this)),
      tap(() => dialogRef.close()),
      takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
    ).subscribe();
  }

  private handleError(e: Error) {
    this.snackBar.open(e.message, null, {
      panelClass: 'danger-background',
      duration: 5000
    });

    return of(e);
  }
}
