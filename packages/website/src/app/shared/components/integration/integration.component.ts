import {Component, OnInit, Input} from '@angular/core';
import {combineLatest, Observable, of} from 'rxjs';
import {catchError, distinctUntilChanged, filter, switchMap, takeUntil, tap} from 'rxjs/operators';
import {Select, Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationBillingStatus, OrganizationModel, OrganizationModelIntegration} from '@pma/shared/types/organization';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {SetIntegrationStatus} from '@store/organizations/organizations.actions';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {TranslocoService} from '@ngneat/transloco';
import {MatDialog} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';

@Component({
  selector: 'app-integration',
  templateUrl: './integration.component.html',
  styleUrls: ['./integration.component.scss']
})
export class IntegrationComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  @Input() type: string;
  integration: OrganizationModelIntegration;
  integrationEnabled = false;
  translationPath = 'organizations.organization.integrations.status';

  trialEndDate = new Date();
  trialDays = 14;
  trialDaysRemaining = 0;
  isTrialPeriod = false;

  constructor(private store: Store,
              private transloco: TranslocoService,
              private snackBar: MatSnackBar,
              private dialog: MatDialog) {
    super();
  }

  ngOnInit(): void {
    this.organization$.pipe(
      filter(Boolean),
      tap((organization: OrganizationModel) => {
        if (organization.integrations && organization.integrations[this.type]) {
          this.integration = organization.integrations[this.type];
          this.integrationEnabled = this.integration.status === 'trial' || this.integration.status === 'live';

          // Set trial period info
          this.trialEndDate = new Date(this.integration.usedFirst.getTime());
          this.trialEndDate.setDate(this.trialEndDate.getDate() + this.trialDays);
          this.trialDaysRemaining = Math.ceil((this.trialEndDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
          this.isTrialPeriod = new Date().getTime() < this.trialEndDate.getTime();
        }
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  integrationSetStatusSlider(event: any) {
    // Prevent change in slider position until after confirmation
    this.integrationEnabled = !this.integrationEnabled;

    // Set confirmation messages and new status (if confirmed)
    let integrationTypeLabel = '';
    switch (this.type) {
      case 'sheets':
        integrationTypeLabel = 'Spreadsheets';
        break;
      case 'sql':
        integrationTypeLabel = 'SQL';
        break;
    }

    let statusNew;
    let messageConfirm;
    let messageNotify;
    let messageBilling;

    if (this.integration.status === 'trial' || this.integration.status === 'live') {
      // Disabling integration
      statusNew = 'paused';

      messageConfirm = this.transloco.translate(this.translationPath  + '.actionPauseConfirm', {integrationType: integrationTypeLabel});
      messageBilling = this.transloco.translate(this.translationPath  + '.actionPauseBilling', {integrationType: integrationTypeLabel});
      messageNotify = this.transloco.translate(this.translationPath  + '.actionPaused', {integrationType: integrationTypeLabel});
    } else {
      // Enabling integration. If the trial period is not over yet, set the status back to 'trial' instead of 'live'
      statusNew = 'live';
      if (this.isTrialPeriod) {
        statusNew = 'trial';
      }

      messageConfirm = this.transloco.translate(this.translationPath  + '.actionResumeConfirm', {integrationType: integrationTypeLabel});
      messageBilling = this.transloco.translate(this.translationPath  + '.actionResumeBilling', {integrationType: integrationTypeLabel});
      messageNotify = this.transloco.translate(this.translationPath  + '.actionResumed', {integrationType: integrationTypeLabel});
    }

    console.log('Trial end date, status new:', this.trialEndDate, statusNew);

    // Update integration if changed is confirmed
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title: messageConfirm, content: messageBilling}});
    dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new SetIntegrationStatus(this.type as OrganizationBillingStatus, statusNew))),
      tap(() => {
        this.integrationEnabled = statusNew === 'trial' || statusNew === 'live';
        this.snackBar.open(messageNotify, null, {
          duration: 3000
        });
      }),
      catchError(this.handleError.bind(this)),
      tap(() => dialogRef.close()),
      takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
    ).subscribe();
  }

  integrationSetStatus(statusNew: string, confirm: string, notify: string, message: string = '') {
    // Set confirmation messages
    let integrationTypeLabel = '';
    switch (this.type) {
      case 'sheets':
        integrationTypeLabel = 'Spreadsheets';
        break;
      case 'sql':
        integrationTypeLabel = 'SQL';
        break;
    }

    const messageConfirm = this.transloco.translate(this.translationPath  + '.' + confirm, {integrationType: integrationTypeLabel});
    const messageNotify = this.transloco.translate(this.translationPath  + '.' + notify, {integrationType: integrationTypeLabel});
    const messageBilling = message === '' ? '' : this.transloco.translate(this.translationPath  + '.' + message);
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title: messageConfirm, content: messageBilling}});

    // Set new status (if confirmed). If the integration is being enabled, and the trial period is not over yet, set the status back to 'trial'
    if (statusNew === 'live' && new Date().getTime() < this.trialEndDate.getTime()) {
      statusNew = 'trial';
    }

    // Update integration status
    dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new SetIntegrationStatus(this.type as OrganizationBillingStatus, statusNew))),
      tap(() => {
        this.snackBar.open(messageNotify, null, {
          duration: 3000
        });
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
