import {Component, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable, of} from 'rxjs';
import {catchError, distinctUntilChanged, filter, map, switchMap, takeUntil, tap} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {UserModel} from '@pma/shared/types/user';
import {OrganizationBillingDetails, OrganizationModel} from '@pma/shared/types/organization';
import {
  CollectInvoices,
  FetchOrganizationBillingUrl,
  RemovePaymentMethod,
  UpdateOrganizationBillingDetails,
} from '@store/organizations/organizations.actions';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {DomSanitizer, SafeUrl} from '@angular/platform-browser';
import {MatDialog} from '@angular/material/dialog';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';
import {BillingService} from '@core/services/billing/billing.service';

@Component({
  selector: 'app-invoice-address',
  templateUrl: './invoice-address.component.html',
  styleUrls: ['./invoice-address.component.scss'],
})
export class InvoiceAddressComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.organizations.billingUrl) billingUrl$: Observable<string>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;
  collapsed = true;
  showAddress = true;

  form: FormGroup = new FormGroup({});
  fields = [
    'companyName',
    'streetAddress',
    'city',
    'state',
    'country',
    'zip',
    'phoneNumber',
    'VAT',
    'customerDisplayName',
  ];

  organizationId: string;
  sanitizedBillingUrl$: Observable<SafeUrl>;
  translationPathRoot = 'organizations.organization.billing.details.';

  // Support
  urlSupportBilling = 'https://support.powermyanalytics.com/portal/en/kb/articles/problem-in-processing-payment';

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private store: Store,
    private sanitizer: DomSanitizer,
    private snackBar: MatSnackBar,
    private dialog: MatDialog,
    private transloco: TranslocoService,
    public billingService: BillingService
  ) {
    super();

    // Billing address form
    this.fields.forEach(field => {
      this.form.registerControl(field, new FormControl('', [Validators.maxLength(200)]));
    });
  }

  ngOnInit() {
    // Billing address form
    this.organization$
      .pipe(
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
      )
      .subscribe();

    // Billing payment
    this.organization$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((organization: OrganizationModel) => {
          this.organizationId = organization.id;
          this.store.dispatch(new FetchOrganizationBillingUrl(this.organizationId));
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    this.sanitizedBillingUrl$ = this.billingUrl$.pipe(
      distinctUntilChanged(),
      filter(Boolean),
      map((url: string) => {
        // console.log('Billing URL:', url);
        return this.sanitizer.bypassSecurityTrustResourceUrl(url);
      })
    );

    this.checkFields();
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

  removePaymentMethod(title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {title, content: message},
      maxWidth: '50vw',
    });

    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => this.store.dispatch(RemovePaymentMethod)),
        tap(() => {
          // Notify user of change
          const messageNotify = this.transloco.translate(this.translationPathRoot + 'paymentMethodRemoved');
          this.snackBar.open(messageNotify, null, {
            duration: 5000,
          });

          this.form.reset();

          // Update billing iFrame
          this.store.dispatch(new FetchOrganizationBillingUrl(this.organizationId));
        }),
        catchError(this.handleError.bind(this)),
        tap(() => dialogRef.close()),
        takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
      )
      .subscribe();
  }

  collectInvoices(title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => this.store.dispatch(CollectInvoices)),
        tap(() => {
          // Notify user of attempt to collect invoices
          const messageNotify = this.transloco.translate(this.translationPathRoot + 'collectInvoicesMessage');
          this.snackBar.open(messageNotify, null, {
            duration: 5000,
          });
        }),
        catchError(this.handleError.bind(this)),
        tap(() => dialogRef.close()),
        takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
      )
      .subscribe();
  }

  // function that checks if the this.organization fields are not empty and if they are, it shows the billing address
  checkFields() {
    this.organization$
      .pipe(
        filter(Boolean),
        map((organization: OrganizationModel) => organization.details),
        distinctUntilChanged(),
        tap(details => {
          if (!details) {
            this.showAddress = true;
          } else {
            // console.log('Billing details:', details);
            this.showAddress = false;
            for (const k of Object.keys(details)) {
              if (details[k] !== '') {
                this.showAddress = true;
                break;
              }
            }
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  private handleError(e: Error) {
    this.snackBar.open(e.message, null, {
      panelClass: 'color-background-warn',
      duration: 5000,
    });

    return of(e);
  }

  navigateToSettings(organizationId: string) {
    this.router.navigate(['organizations', organizationId, 'settings']);
  }
}
