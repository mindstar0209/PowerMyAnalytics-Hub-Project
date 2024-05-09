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
import {
  CancelPlan,
  PauseTogglePlan,
  ReactivateSubscription,
  RemoveOrganizationMember,
  RemoveSQLDatabase,
  SetOrganizationName,
} from '@store/organizations/organizations.actions';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {Router} from '@angular/router';
import {SettingsService} from '@core/services/settings/settings.service';
import {BillingService} from '@core/services/billing/billing.service';
import {ExitSurveyComponent} from './exit-survey/exit-survey.component';
import {PauseSurveyComponent} from './pause-survey/pause-survey.component';

interface SettingItem {
  itemKey: string;
  itemType: 'radio' | 'slider';
  itemIsSubtitle: boolean; // Whether to show a subtitle
  itemIsDescription: boolean; // Whether to show a description
  itemIsHubOwner: boolean; // Only the hub owner can see and modify this item
  itemOptions: {optionKey: string; optionValue: string}[];
  itemOptionValue: string | boolean;
}

interface SettingGroup {
  groupTarget: 'user' | 'organization' | 'other'; // Setting is applied to this target
  groupKey: string;
  groupIsHubOwner: boolean; // Only the hub owner can modify this group
  groupItems: SettingItem[];
}

@Component({
  selector: 'app-settings',
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.scss'],
})
export class SettingsComponent extends BaseComponent implements OnInit {
  @Select(state => state.auth.user) user$: Observable<UserModel>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(OrganizationsState.list) organizations$: Observable<OrganizationModel[]>;
  @Select(OrganizationsState) organizationsState$: Observable<OrganizationsStateModel>;

  translationPathRoot = 'organizations.organization.settings.';

  // Support
  urlSupport = 'https://support.powermyanalytics.com/portal/en/newticket';
  urlSupportCancel = 'https://support.powermyanalytics.com/portal/en/kb/articles/cancelling-your-account';

  // Current organization and user
  organizationId: string;
  organization: OrganizationModel;
  user: UserModel;

  // Hub defaults
  defaultOrganizationId: string;
  defaultModeDark = false;

  // Hub settings
  form: FormGroup;
  organizationName = '';
  originalName = '';
  showSaveButton = false;

  // Other settings
  settingGroups: SettingGroup[] = [
    {
      groupTarget: 'other',
      groupKey: 'sql', // SQL warehouse
      groupIsHubOwner: true,
      groupItems: [
        {
          itemKey: 'hosting',
          itemType: 'radio',
          itemIsSubtitle: true,
          itemIsDescription: true,
          itemIsHubOwner: true,
          itemOptions: [
            {optionKey: 'pma', optionValue: 'pma'},
            {optionKey: 'self', optionValue: 'self'},
          ],
          itemOptionValue: 'pma',
        },
      ],
    },
    {
      groupTarget: 'organization',
      groupKey: 'security', // Security
      groupIsHubOwner: true,
      groupItems: [
        {
          itemKey: 'subscriptionAndBilling',
          itemType: 'slider',
          itemIsSubtitle: false,
          itemIsDescription: false,
          itemIsHubOwner: true,
          itemOptions: [{optionKey: 'subscriptionOnlyOwner', optionValue: ''}],
          itemOptionValue: false,
        },
        {
          itemKey: 'subscriptionAndBilling',
          itemType: 'slider',
          itemIsSubtitle: false,
          itemIsDescription: false,
          itemIsHubOwner: true,
          itemOptions: [{optionKey: 'billingOnlyOwnerAndContacts', optionValue: ''}],
          itemOptionValue: false,
        },
        /*
        {
          itemKey: 'dataSecurity',
          itemType: 'slider',
          itemIsSubtitle: false,
          itemIsDescription: false,
          itemIsHubOwner: true,
          itemOptions: [{optionKey: 'personallyIdentifiableInfo', optionValue: ''}],
          itemOptionValue: true
        }
        */
      ],
    },
    {
      groupTarget: 'user',
      groupKey: 'notifications', // Email notifications
      groupIsHubOwner: false,
      groupItems: [
        {
          itemKey: 'email',
          itemType: 'slider',
          itemIsSubtitle: false,
          itemIsDescription: true,
          itemIsHubOwner: true,
          itemOptions: [{optionKey: 'billing', optionValue: ''}], // plan allowance exceeded, plan price increase
          itemOptionValue: false,
        },
        {
          itemKey: 'email',
          itemType: 'slider',
          itemIsSubtitle: false,
          itemIsDescription: true,
          itemIsHubOwner: true,
          itemOptions: [{optionKey: 'hub', optionValue: ''}], // hub feature updates, outage notifications
          itemOptionValue: false,
        },
        {
          itemKey: 'email',
          itemType: 'slider',
          itemIsSubtitle: false,
          itemIsDescription: true,
          itemIsHubOwner: false,
          itemOptions: [{optionKey: 'product', optionValue: ''}], // product news
          itemOptionValue: false,
        },
      ],
    },
  ];

  // SQL warehouse setting
  isPlanEnterprise = false;
  isSqlConfigured = false;
  validNameRegex = /^[A-Za-z0-9\p{L}!@#$'`]+(?:[ _-][A-Za-z0-9\p{L}!@#$'`]+)*$/u;
  constructor(
    private store: Store,
    private snackBar: MatSnackBar,
    private transloco: TranslocoService,
    private router: Router,
    private dialog: MatDialog,
    private settingsService: SettingsService,
    public billingService: BillingService,
    public survey: MatDialog
  ) {
    super();
  }

  ngOnInit() {
    // Organization owners can rename the organization
    this.form = new FormGroup({
      organizationName: new FormControl(null, [Validators.required]),
    });

    // Current organization
    this.organization$
      .pipe(
        filter(Boolean),
        distinctUntilChanged((a: OrganizationModel, b: OrganizationModel) => a.id === b.id),
        tap((organization: OrganizationModel) => {
          this.organization = organization;
          this.organizationId = organization.id;

          // Allow editing hub name
          this.form.patchValue({organizationName: organization.name});

          // SQL warehouse requires Enterprise plan
          this.isPlanEnterprise = organization.billing.planCode.indexOf('ENT') > -1;

          // SQL warehouse settings
          this.isSqlConfigured = false;
          if (organization.sqlDatabase && organization.sqlDatabase.status && organization.sqlDatabase.status.isValid) {
            this.isSqlConfigured = true;
            this.setSettingValue('sql', 'hosting', 'self');
          }

          if (!this.validNameRegex.test(this.organization.name)) {
            this.store.dispatch(new SetOrganizationName(`${this.user.displayName}'s Hub`));
            this.resetOrganizationName();
          }
          // General organization settings
          this.settingInitialize('organization');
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

          // User settings
          this.settingInitialize('user');
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Set the first organization as the default if the user does not have a default organization
    this.organizationsState$
      .pipe(
        filter(state => state?.isInitialized),
        tap(state => {
          if (!this.defaultOrganizationId) {
            this.defaultOrganizationId = Object.keys(state.entities)[0];
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
    this.form
      .get('organizationName')
      .valueChanges.pipe(
        distinctUntilChanged(),
        tap(value => {
          this.showSaveButton = value !== this.organization.name;
        })
      )
      .subscribe();
  }
  resetOrganizationName() {
    this.form.patchValue({organizationName: this.organization.name});
  }
  async openExitSurvey(id, confirm, content) {
    const dialogRef = this.survey.open(ExitSurveyComponent, {
      width: '80%',
      minWidth: '588px',
      minHeight: '366px',
      maxWidth: '765px',
      autoFocus: false,
      panelClass: ['survey-dialog'],
      data: {
        admin: this.user.isAdmin,
        subId: this.organization.billing.subscriptionId,
      },
    });

    dialogRef.afterClosed().subscribe(async result => {
      try {
        if (result === 'adminCancel') {
          await this.cancelSubscription(id, confirm, content);
        }
        if (result === true) {
          this.snackBar.open('Thank you for your feedback!' + '\n', null, {
            duration: 5000,
            verticalPosition: 'bottom',
          });
          await this.cancelSubscription(id, confirm, content);
        }
      } catch (e) {
        throw e.message;
      }
    });
  }
  async openPauseSurvey(status, confirm) {
    const dialogRef = this.survey.open(PauseSurveyComponent, {
      width: '80%',
      minWidth: '588px',
      minHeight: '366px',
      maxWidth: '765px',
      autoFocus: false,
      panelClass: ['survey-dialog'],
      data: {
        admin: this.user.isAdmin,
        subId: this.organization.billing.subscriptionId,
      },
    });

    dialogRef.afterClosed().subscribe(async result => {
      try {
        if (result === 'adminCancel') {
          await this.pauseTogglePlan(status, confirm);
        }
        if (result === true) {
          this.snackBar.open('Thank you for your feedback!' + '\n', null, {
            duration: 5000,
            verticalPosition: 'bottom',
          });
          await this.pauseTogglePlan(status, confirm);
        }
      } catch (e) {
        throw e.message;
      }
    });
  }

  async setDefaultOrganization(organizationId: string) {
    let messageNotify = this.transloco.translate(this.translationPathRoot + 'defaultOrganizationUpdated');
    this.defaultOrganizationId = organizationId;
    try {
      await this.settingsService.updateSettingUser(this.user.uid, 'defaultOrganization', this.defaultOrganizationId);
    } catch (e) {
      messageNotify = 'Setting default organization failed.';
      console.error(e.message);
    }
    this.snackBar.open(messageNotify, null, {
      duration: 3000,
    });
  }

  async changeMode() {
    let messageNotify = this.transloco.translate(this.translationPathRoot + 'defaultModeUpdated');
    try {
      await this.settingsService.updateSettingUser(this.user.uid, 'defaultModeDark', this.defaultModeDark);
    } catch (e) {
      messageNotify = 'Settings default mode failed.';
      console.error(e.message);
    }
    this.snackBar.open(messageNotify, null, {
      duration: 3000,
    });
  }

  setOrganizationName() {
    if (!this.validNameRegex.test(this.organization.name)) {
      this.store.dispatch(new SetOrganizationName(`${this.user.displayName}'s Hub`));
      this.resetOrganizationName();
      return;
    }
    const name = this.form.get('organizationName').value;
    this.store.dispatch(new SetOrganizationName(name));
    this.showSaveButton = false;
  }

  cancelSubscription(organizationId: string, title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {title, content: message, url: this.urlSupportCancel},
    });

    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => this.store.dispatch(new CancelPlan(organizationId))),
        tap(() => {
          // Notify user of change
          const messageNotify = this.transloco.translate(this.translationPathRoot + 'subscriptionCancelled');
          this.snackBar.open(messageNotify, null, {
            duration: 3000,
          });
        }),
        catchError(this.handleError.bind(this)),
        tap(() => dialogRef.close()),
        takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
      )
      .subscribe();
  }

  async reactivateSubscription(organizationId: string, title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => this.store.dispatch(new ReactivateSubscription(organizationId))),
        tap(() => {
          // Notify user of reactivation and instruct user to update payment method if the subscription was "cancelled_from_dunning"
          let translationKey = 'subscriptionReactivated';
          if (this.organization.billing.status === 'cancelled_from_dunning') {
            translationKey = 'subscriptionReactivatedDunning';
          }

          const messageNotify = this.transloco.translate(this.translationPathRoot + translationKey);
          this.snackBar.open(messageNotify, null, {
            duration: 3000,
          });
        }),
        catchError(this.handleError.bind(this)),
        tap(async () => {
          dialogRef.close();

          // Navigate to billing page so user can update payment
          if (this.organization.billing.status === 'cancelled_from_dunning') {
            await this.router.navigate(['organizations', this.organizationId, 'billing']);
          }
        }),
        takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
      )
      .subscribe();
  }

  pauseTogglePlan(billingStatus: string, title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => this.store.dispatch(PauseTogglePlan)),
        tap(() => {
          // Notify user of change
          const translationKey = billingStatus === 'paused' ? 'subscriptionResumed' : 'subscriptionPaused';
          const messageNotify = this.transloco.translate(this.translationPathRoot + translationKey);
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

  removeMember(organizationId: string, userId: string, title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => this.store.dispatch(new RemoveOrganizationMember(userId, organizationId))),
        tap(() => {
          // Notify user of change
          const messageNotify = this.transloco.translate(this.translationPathRoot + 'userRemoved');
          this.snackBar.open(messageNotify, null, {
            duration: 3000,
          });
        }),
        catchError(this.handleError.bind(this)),
        tap(() => dialogRef.close()),
        takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
      )
      .subscribe();
  }

  removeDatabase() {
    const title = this.transloco.translate('organizations.organization.integrations.sql.removeSqlConfirm');
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title}});

    dialogRef.componentInstance.action
      .pipe(
        tap(result => {
          if (!result) {
            // If not confirmed, change setting to back to self-hosted
            this.setSettingValue('sql', 'hosting', 'self');
          }
        }),
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => this.store.dispatch(new RemoveSQLDatabase())),
        tap(() => {
          dialogRef.close();
          this.isSqlConfigured = false;

          const messageNotify = this.transloco.translate('organizations.organization.integrations.sql.removeSqlDone');
          this.snackBar.open(messageNotify, null, {
            duration: 3000,
          });
        }),
        catchError(this.handleError.bind(this)),
        takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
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

  isSettingDisabled(settingGroupKey: string) {
    return settingGroupKey === 'sql' && !this.isPlanEnterprise;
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
        if (index === group.groupItems.length - 1) {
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

  async settingSave(settingGroupKey: string) {
    if (settingGroupKey === 'sql') {
      // Setting (SQL warehouse) is handled explicitly

      if (this.isSettingDisabled(settingGroupKey)) {
        // Organization is not in Enterprise plan
        // Contact support
        window.open(this.urlSupport, '_blank');
      } else {
        // Configure SQL warehouse
        await this.router.navigate(['organizations', this.organizationId, 'integrations', 'sql']);
      }
    } else {
      // Settings (generic) are saved in 'users' or 'organizations' Firestore collection

      const settingsGroup = this.settingGroups.find(g => g.groupKey === settingGroupKey);
      if (settingsGroup) {
        // Update the settings
        try {
          settingsGroup.groupItems.map(item => {
            const updateKey = settingsGroup.groupKey + '.' + item.itemKey + '.' + item.itemOptions[0].optionKey;
            const updateValue = item.itemOptionValue;

            // console.log('Settings update:', settingsGroup.groupTarget, updateKey, updateValue);
            if (settingsGroup.groupTarget === 'organization') {
              this.settingsService.updateSettingOrganization(this.organization.id, updateKey, updateValue);
            } else if (settingsGroup.groupTarget === 'user') {
              this.settingsService.updateSettingUser(this.user.uid, updateKey, updateValue);
            }
          });

          // Notify user of change
          const messageNotify = this.transloco.translate(this.translationPathRoot + 'settingUpdated');
          this.snackBar.open(messageNotify, null, {
            duration: 3000,
          });
        } catch (e) {
          console.log('Settings update exception:', e);
        }
      }
    }
  }

  settingInitialize(target: string) {
    // Special user settings
    if (target === 'user') {
      this.settingInitializeUser();
    }

    // General settings for user or organization
    this.settingGroups
      .filter(g => g.groupTarget === target)
      .forEach(group => {
        group.groupItems.forEach(item => {
          if (target === 'user') {
            if (
              this.user.settings &&
              this.user.settings[group.groupKey] &&
              this.user.settings[group.groupKey][item.itemKey]
            ) {
              if (
                item.itemOptions.length > 0 &&
                this.user.settings[group.groupKey][item.itemKey][item.itemOptions[0].optionKey] !== undefined
              ) {
                item.itemOptionValue = this.user.settings[group.groupKey][item.itemKey][item.itemOptions[0].optionKey];
              }
            }
          } else if (target === 'organization') {
            if (
              this.organization.settings &&
              this.organization.settings[group.groupKey] &&
              this.organization.settings[group.groupKey][item.itemKey]
            ) {
              if (
                item.itemOptions.length > 0 &&
                this.organization.settings[group.groupKey][item.itemKey][item.itemOptions[0].optionKey] !== undefined
              ) {
                item.itemOptionValue =
                  this.organization.settings[group.groupKey][item.itemKey][item.itemOptions[0].optionKey];
              }
            }
          }
        });
      });
  }

  settingInitializeUser() {
    // Default hub
    if (this.user && this.user.settings && this.user.settings.defaultOrganization) {
      this.defaultOrganizationId = this.user.settings.defaultOrganization;
    }

    // Default mode
    if (this.user && this.user.settings && this.user.settings.defaultModeDark) {
      this.defaultModeDark = this.user.settings.defaultModeDark;
    }
  }
}
