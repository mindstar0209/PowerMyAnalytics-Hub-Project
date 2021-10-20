import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable, of} from 'rxjs';
import {catchError, distinctUntilChanged, filter, switchMap, takeUntil, tap} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {UserModel} from '@pma/shared/types/user';
import {OrganizationModel} from '@pma/shared/types/organization';
import {OrganizationsState, OrganizationsStateModel} from '@store/organizations/organizations.state';
import {MatDialog} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {CancelPlan, PauseTogglePlan, ReactivateSubscription, RemoveOrganizationMember, RemoveSQLDatabase, SetOrganizationName} from '@store/organizations/organizations.actions';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {toShortISO} from '@pma/shared/utils/date/date';
import {Router} from '@angular/router';
import {uniq} from 'lodash';
import {SettingsService} from '@core/services/settings/settings.service';

interface SettingItem {
  itemKey: string;
  itemType: 'radio' | 'slider';
  itemIsSubtitle: boolean;
  itemIsHubOwner: boolean;
  itemOptions: { optionKey: string, optionValue: string }[];
  itemOptionValue: string | boolean;
}

interface SettingGroup {
  groupKey: string;
  groupIsHubOwner: boolean;
  groupItems: SettingItem[];
}

@Component({
  selector: 'app-settings',
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.scss']
})
export class SettingsComponent extends BaseComponent implements OnInit {
  @Select(state => state.auth.user) user$: Observable<UserModel>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(OrganizationsState.list) organizations$: Observable<OrganizationModel[]>;
  @Select(OrganizationsState) organizationsState$: Observable<OrganizationsStateModel>;

  translationPathRoot = 'organizations.organization.settings.';
  urlSupport = 'https://support.powermyanalytics.com/portal/en/newticket';

  // Currrent organiztion and user
  organizationId: string;
  defaultOrganizationId: string;
  organization: OrganizationModel;
  user: UserModel;

  // Hub settings
  form: FormGroup;

  // Other settings
  settingGroups: SettingGroup[] = [
    {
      groupKey: 'sql', // SQL warehouse
      groupIsHubOwner: true,
      groupItems: [
        {
          itemKey: 'hosting',
          itemType: 'radio',
          itemIsSubtitle: true,
          itemIsHubOwner: true,
          itemOptions: [
            {optionKey: 'pma', optionValue: 'pma'},
            {optionKey: 'self', optionValue: 'self'}
          ],
          itemOptionValue: 'pma'
        }
      ]
    },
    {
      groupKey: 'notifications', // Email notifications
      groupIsHubOwner: false,
      groupItems: [
        {
          itemKey: 'email',
          itemType: 'slider',
          itemIsSubtitle: false,
          itemIsHubOwner: true,
          itemOptions: [{optionKey: 'hub', optionValue: ''}],
          itemOptionValue: false
        },
        {
          itemKey: 'email',
          itemType: 'slider',
          itemIsSubtitle: false,
          itemIsHubOwner: false,
          itemOptions: [{optionKey: 'product', optionValue: ''}],
          itemOptionValue: false
        }
      ]
    }
  ];

  // SQL warehouse setting
  isPlanEnterprise = false;
  isSqlConfigured = false;

  constructor(private store: Store,
              private snackBar: MatSnackBar,
              private transloco: TranslocoService,
              private router: Router,
              private dialog: MatDialog,
              private settingsService: SettingsService) {
    super();
  }

  ngOnInit() {
    // Organization owners can rename the organization
    this.form = new FormGroup({
      organizationName: new FormControl(null, [Validators.required])
    });

    // Current organization
    this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged((a: OrganizationModel, b: OrganizationModel) => a.id === b.id),
      tap((organization: OrganizationModel) => {
        this.organization = organization;
        this.organizationId = organization.id;

        // Allow editing hub name
        this.form.patchValue({organizationName: organization.name});

        // SQL warehouse requires Enterprise plan
        this.isPlanEnterprise = organization.billing.planCode.indexOf('ENT') > -1;

        // SQL warehouse configuration state
        this.isSqlConfigured = false;
        if (organization.sqlDatabase && organization.sqlDatabase.status && organization.sqlDatabase.status.isValid) {
          this.isSqlConfigured = true;
          this.setSettingValue('sql', 'hosting', 'self');
        }
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Current user
    this.user$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      tap((user: UserModel) => {
        this.user = user;
        this.settingInitializeUser();
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Set first organization as the default if the user does not have a default organization
    this.organizationsState$.pipe(
      filter(state => state && state.isInitialized),
      tap(state => {
        if (!this.defaultOrganizationId) {
          this.defaultOrganizationId = Object.keys(state.entities)[0];
        }
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  setDefaultOrganization(organizationId: string) {
    this.defaultOrganizationId = organizationId;
    this.settingsService.updateSetting(this.user.uid, 'defaultOrganization', this.defaultOrganizationId);

    const messageNotify = this.transloco.translate(this.translationPathRoot + 'defaultOrganizationUpdated');
    this.snackBar.open(messageNotify, null, {
      duration: 3000
    });
  }

  hyphenateId(id: string): string {
    let hyphenated = '';

    for (let i = 0; i <= id.length; i++) {
      hyphenated += id.charAt(i);
      if (i % 5 === 0) {
        hyphenated += '-';
      }
    }

    return hyphenated;
  }

  setOrganizationName() {
    const name = this.form.get('organizationName').value;
    this.store.dispatch(new SetOrganizationName(name));
  }

  statusColor(status: string) {
    if (status === 'live') {
      return 'primary';
    }
    if (status === 'cancelled' || status === 'trial_expired') {
      return 'warn';
    }
    return 'accent';
  }

  isOwner(organization: OrganizationModel, user: UserModel): boolean {
    if (organization.users[user.uid] && organization.users[user.uid] === 'owner') {
      return true;
    }

    return false;
  }

  canRemoveSelf(organization: OrganizationModel, user: UserModel): boolean {
    if (organization.users[user.uid] && organization.users[user.uid] !== 'owner') {
      return true;
    }

    return false;
  }

  canCancel(organization: OrganizationModel, user: UserModel): boolean {
    if (this.isOwner(organization, user) &&
      organization.billing.status !== 'cancelled' &&
      organization.billing.status !== 'trial_expired') {
      return true;
    }

    return false;
  }

  canReactivate(organization: OrganizationModel, user: UserModel): boolean {
    if (!this.isOwner(organization, user)) {
      return false;
    }

    if (!this.isBillingCancelled(organization)) {
      return false;
    }

    // A cancelled subscription can be reactivated when it was cancelled while 'live' and a payment method exists
    if (organization.billing.paymentMethod) {
      return true;
    }

    // A cancelled subscription can be reactivated when it was cancelled during 'trial'
    if (organization.billing.lastBilling.date && toShortISO(organization.billing.lastBilling.date) === toShortISO(organization.createdAt)) {
      return true;
    }

    return false;
  }

  cancelSubscription(organizationId: string, title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new CancelPlan(organizationId))),
      tap(() => {
        // Notify user of change
        const messageNotify = this.transloco.translate(this.translationPathRoot + 'subscriptionCancelled');
        this.snackBar.open(messageNotify, null, {
          duration: 3000
        });
      }),
      catchError(this.handleError.bind(this)),
      tap(() => dialogRef.close()),
      takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
    ).subscribe();
  }

  reactivateSubscription(organizationId: string, title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new ReactivateSubscription(organizationId))),
      tap(() => {
        // Notify user of reactivation and instruct user to update payment method if the subscription was "cancelled_from_dunning"
        let translationKey = 'subscriptionReativated';
        if (this.organization.billing.status === 'cancelled_from_dunning') {
          translationKey = 'subscriptionReativatedDunning';
        }

        const messageNotify = this.transloco.translate(this.translationPathRoot + translationKey);
        this.snackBar.open(messageNotify, null, {
          duration: 3000
        });
      }),
      catchError(this.handleError.bind(this)),
      tap(() => dialogRef.close()),
      takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
    ).subscribe();
  }

  isBillingCancelled(organization: OrganizationModel) {
    return ['cancelled', 'cancelled_from_dunning'].indexOf(organization.billing.status) > -1;
  }

  pauseTogglePlan(billingStatus: string, title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(PauseTogglePlan)),
      tap(() => {
        // Notify user of change
        const translationKey = billingStatus === 'paused' ? 'subscriptionResumed' : 'subscriptionPaused';
        const messageNotify = this.transloco.translate(this.translationPathRoot + translationKey);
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

  removeMember(organizationId: string, userId: string, title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new RemoveOrganizationMember(userId, organizationId))),
      tap(() => {
        // Notify user of change
        const messageNotify = this.transloco.translate(this.translationPathRoot + 'userRemoved');
        this.snackBar.open(messageNotify, null, {
          duration: 3000
        });
      }),
      catchError(this.handleError.bind(this)),
      tap(() => dialogRef.close()),
      takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
    ).subscribe();
  }

  removeDatabase() {
    const title = this.transloco.translate('organizations.organization.integrations.sql.removeSqlConfirm');
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title}});

    dialogRef.componentInstance.action.pipe(
      tap(result => {
        if (!result) {
          // If not confirmed, change setting to back to self-hosted
          this.setSettingValue('sql', 'hosting', 'self');
        }
      }),
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new RemoveSQLDatabase())),
      tap(() => {
        dialogRef.close();
        this.isSqlConfigured = false;

        const messageNotify = this.transloco.translate('organizations.organization.integrations.sql.removeSqlDone');
        this.snackBar.open(messageNotify, null, {
          duration: 3000
        });
      }),
      catchError(this.handleError.bind(this)),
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

  isSettingDisabled(settingGroupKey: string) {
    if (settingGroupKey === 'sql' && !this.isPlanEnterprise) {
      return true;
    }

    return false;
  }

  isSettingItemRepeated(settingGroupKey: string, index: number) {
    // Is a setting item repeated?
    let isRepeated = false;

    if (index > 0) {
      const group = this.settingGroups.find(g => g.groupKey === settingGroupKey);
      if (group) {
        const groupItem = group.groupItems[index];
        const groupItemPrevious = group.groupItems[index - 1];

        if (groupItem.itemKey === groupItemPrevious.itemKey) {
          isRepeated = true;
        }
      }
    }

    return isRepeated;
  }

  isSettingItemActionable(settingGroupKey: string, index: number) {
    // The last item of a repeated set of items is actionable
    let isActionable = false;

    if (index > 0) {
      const group = this.settingGroups.find(g => g.groupKey === settingGroupKey);
      if (group) {
        const groupItemKeys = uniq(group.groupItems.map(i => i.itemKey));
        if (groupItemKeys.length === 1 && index === group.groupItems.length - 1) {
          isActionable = true;
        }
      }
    }

    return isActionable;
  }

  setSettingValue(groupKey: string, itemKey: string, settingValue: string) {
    const group = this.settingGroups.find(g => g.groupKey === groupKey);
    if (group) {
      const groupItem = group.groupItems.find(i => i.itemKey === itemKey);
      if (groupItem) {
        groupItem.itemOptionValue = settingValue;
      }
    }
  }

  settingChange(settingGroupKey: string, settingChange: any) {
    const settingValue = settingChange.value;
    // console.log('settingChange:', settingGroupKey, settingValue);

    if (settingGroupKey === 'sql') {
      // Setting (SQL warehouse)

      if (settingValue === 'pma' && this.isSqlConfigured) {
        // When switching from self-hosted back to PMA-hosted, require confirmation and then remove SQL configuration
        this.removeDatabase();
      }
    } else {
      // Setting (generic)
    }
  }

  settingSave(settingGroupKey: string) {
    if (settingGroupKey === 'sql') {
      // Setting (SQL warehouse) is handled explicitly

      if (this.isSettingDisabled(settingGroupKey)) { // Organization is not in Enterprise plan
        // Contact support
        window.open(this.urlSupport, '_blank');
      } else {
        // Configure SQL warehouse
        this.router.navigate(['organizations', this.organizationId, 'integrations', 'sql']);
      }
    } else {
      // Setting (generic) are saved in 'users' Firestore collection

      const settingsGroup = this.settingGroups.find(g => g.groupKey === settingGroupKey);
      if (settingsGroup) {
        // Update the user settings
        try {
          settingsGroup.groupItems.map(item => {
            const updateKey = item.itemKey + '.' + item.itemOptions[0].optionKey;
            const updateValue = item.itemOptionValue;

            // console.log('Settings update:', updateKey, updateValue);
            this.settingsService.updateSetting(this.user.uid, updateKey, updateValue);

            // Notify user of change
            const messageNotify = this.transloco.translate(this.translationPathRoot + 'settingUpdated');
            this.snackBar.open(messageNotify, null, {
              duration: 3000
            });
          });
        } catch (e) {
          console.log('Settings update exception:', e);
        }
      }
    }
  }

  settingInitializeUser() {
    // console.log('Initilize user settings:', this.user.settings);

    // Default hub
    if (this.user && this.user.settings && this.user.settings.defaultOrganization) {
      this.defaultOrganizationId = this.user.settings.defaultOrganization;
    }

    // Other settings
    const group = this.settingGroups.find(g => g.groupKey === 'notifications');
    if (group) {
      const itemNotificationHub = group.groupItems.find(item => item.itemOptions.length > 0 && item.itemOptions[0].optionKey === 'email.hub');
      if (itemNotificationHub && this.user.settings && this.user.settings.email && this.user.settings.email.hub) {
        itemNotificationHub.itemOptionValue = this.user.settings.email.hub;
      }

      const itemNotificationProduct = group.groupItems.find(item => item.itemOptions.length > 0 && item.itemOptions[0].optionKey === 'email.product');
      if (itemNotificationProduct && this.user.settings && this.user.settings.email && this.user.settings.email.product) {
        itemNotificationProduct.itemOptionValue = this.user.settings.email.product;
      }
    }
  }

}
