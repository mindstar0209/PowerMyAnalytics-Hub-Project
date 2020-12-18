import {Component, Input, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {FormControl, FormGroup} from '@angular/forms';
import {Select, Store} from '@ngxs/store';
import {Observable, of} from 'rxjs';
import {distinctUntilChanged, filter, map, takeUntil, tap, catchError, switchMap} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {UserModel} from '../../../../../../shared/types/user';
import {OrganizationModel, OrganizationModelBilling, OrganizationModelBillingDetails} from '../../../../../../shared/types/organization';
import {UpdateOrganizationBillingDetails} from '@core/store/organizations/organizations.actions';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {FetchOrganizationBillingUrl, RemovePaymentMethod, ReactivateSubscription} from '@store/organizations/organizations.actions';
import {DomSanitizer, SafeUrl} from '@angular/platform-browser';
import {MatDialog} from '@angular/material/dialog';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';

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
  fields = ['companyName', 'streetAddress', 'city', 'state', 'country', 'zip', 'phoneNumber', 'VAT'];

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
      this.form.registerControl(field, new FormControl(''));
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

    // Billing payment, get payment URL only when the subscription is active

    this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      tap((organization: OrganizationModel) => {
        if (organization.billing.isActive) {
          this.store.dispatch(new FetchOrganizationBillingUrl());
        }
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    this.sanitizedBillingUrl$ = this.billingUrl$.pipe(
      distinctUntilChanged(),
      filter(Boolean),
      map((url: string) => {
        console.log('Billing URL:', url);
        return this.sanitizer.bypassSecurityTrustResourceUrl(url);
      })
    );
  }

  isDisabled(value: any, details: OrganizationModelBillingDetails) {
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

  isBillingExpired(billing: OrganizationModelBilling) {
    return ['expired', 'trial_expired'].indexOf(billing.status) > -1;
  }

  isBillingCancelled(billing: OrganizationModelBilling) {
    return ['cancelled', 'cancelled_from_dunning'].indexOf(billing.status) > -1;
  }

  navigateBillingExplain() {
    // console.log('Route parent:', this.route.parent.parent.url);
    this.router.navigate(['billing-explain'], {relativeTo: this.route.parent.parent});
  }

  save() {
    this.store.dispatch(new UpdateOrganizationBillingDetails(this.form.value as OrganizationModelBillingDetails));
  }

  removePaymentMethod(title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    const sub = dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(RemovePaymentMethod)),
      tap(() => dialogRef.close()),
      catchError(this.handleError.bind(this)),
      tap(() => {
        // Success

        dialogRef.close();
        this.form.reset();

        // Notify user of change

        const messageNotify = this.transloco.translate(this.translationPathRoot + 'paymentMethodRemoved');

        this.snackBar.open(messageNotify, null, {
          panelClass: 'danger-background',
          duration: 5000
        });

        // Update billing iFrame

        this.store.dispatch(FetchOrganizationBillingUrl);
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    dialogRef.afterClosed().pipe(
      tap(() => sub.unsubscribe()),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  reactivateSubscription(title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    const sub = dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(ReactivateSubscription)),
      tap(() => dialogRef.close()),
      catchError(this.handleError.bind(this)),
      tap(() => {
        // Success

        dialogRef.close();
        this.form.reset();

        // Notify user of change

        const messageNotify = this.transloco.translate(this.translationPathRoot + 'reactivated');

        this.snackBar.open(messageNotify, null, {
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

  private handleError(e: Error) {
    this.snackBar.open(e.message, null, {
      panelClass: 'danger-background',
      duration: 5000
    });

    return of(e);
  }
}
