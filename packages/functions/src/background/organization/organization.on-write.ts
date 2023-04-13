import * as functions from 'firebase-functions';
import {OnWriteDocument} from '../on-write.documennt';
import {LogsService} from '../../services/logs/logs.service';
import {UsersService} from '../../services/users.service';
import {Organization, OrganizationDocument} from '../../../../shared/types/organization';
import {isEqual} from 'lodash';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {MailchimpListService} from '../../services/mailchimp.service';
import {SubscriptionsService} from '../../services/subscriptions/zoho.service';
import {calculateBilling} from '../../../../shared/utils/billing/billing';
import {accountsService, organizationsService, subscriptionService, emailsService} from '../../services';
import {Analytics} from '../../utils/ga/ga';
import * as sanitizeHtml from 'sanitize-html';
export class OnWriteOrganization extends OnWriteDocument {
  entity = 'Organization';

  updateFieldsTriggers = [
    {description: 'On Update Users', fields: ['users'], handler: this.onUpdateUsers.bind(this)},
    {description: 'On Added Users', fields: ['users'], handler: this.handleAddedUsers.bind(this)},
    {description: 'On Removed Users', fields: ['users'], handler: this.handleRemovedUsers.bind(this)},
    {description: 'On Removed Connection', fields: ['connections'], handler: this.handleRemovedConnections.bind(this)},
    {description: 'On Details Changed', fields: ['details'], handler: this.handleDetailsChange.bind(this)},
    {
      description: 'On Tags Changed',
      fields: ['billing', 'connections', 'usersData', 'integrations'],
      handler: this.handleTagsChange.bind(this),
    },
  ];

  async onCreate(): Promise<any> {
    console.log('on create is running');
    const orgOrgName = this.snapshot.after.get('name');
    const organizationName = sanitizeHtml(this.snapshot.after.get('name'));
    if (orgOrgName !== organizationName) {
      await this.snapshot.after.ref.update({name: organizationName});
      console.log('Organization created after sanitization', this.snapshot.after.id);
    }
    return Promise.all([super.onCreate(), organizationsService.patchUsersData(this.snapshot.after)]);
  }

  async onUpdate(): Promise<any> {
    console.log('on update is running');
    const orgOrgName = this.snapshot.after.get('name');
    const organizationName = sanitizeHtml(orgOrgName);
    if (orgOrgName !== organizationName) {
      {
        await this.snapshot.after.ref.update({name: organizationName});
        console.log('Organization updated after sanitization', this.snapshot.after.id);
      }
    }
    return this.correctBilling();
  }

  /**
   * 1. Whenever the users property is changed, refresh `usersData`.
   * 2. If some users has been removed, notify them
   */
  async onUpdateUsers() {
    return organizationsService.patchUsersData(this.snapshot.after);
  }

  async stageMailchimpTags(organization: FirebaseFirestore.DocumentData, mailchimp: any) {
    const connections = organization.get('connections');
    const integrations = organization.get('integrations');
    const usersData = organization.get('usersData');
    const users = organization.get('users');
    const billing = organization.get('billing');

    // Add hub owners to list
    if (usersData) {
      for (const userData of usersData) {
        if (users[userData.uid] === 'owner') {
          mailchimp.addMember(userData.email);
        }
      }
    }

    // Add tags based on current state of organization.
    const tags: Dictionary<string[]> = {
      progress: ['none'],
      payment: billing.paymentMethod ? ['yes'] : ['no'],
      status: [billing.status],
      plan: [billing.planCode],
    };

    Object.values(connections).forEach((connection: any) => {
      tags[connection.type] = ['auth'];
      tags['progress'] = ['auth'];
    });

    Object.values(connections).forEach((connection: any) => {
      if (connection.usage && Object.keys(connection.usage).length > 0) {
        tags['progress'] = ['report'];
        tags[connection.type] = ['report'];
        Object.keys(connection.usage).forEach(usageKey => (tags[usageKey] = ['report']));
      }
    });

    // Add progress tags for each integration
    if (integrations) {
      tags['progress'] = [...tags['progress'], ...Object.keys(integrations)];
    }

    Object.entries(tags).forEach(([key, values]) => {
      values.forEach(value => mailchimp.addTag(key + ':' + value));
    });

    return mailchimp.getStagedTags();
  }

  async handleTagsChange() {
    const organizationBefore = this.snapshot.before;
    const organizationAfter = this.snapshot.after;
    const organizationId = organizationBefore.id;

    // Handle only the latest update
    const isLatestUpdate = await this.lockEvent('handleTagsChange');
    if (!isLatestUpdate) {
      return;
    }

    const mailchimp = new MailchimpListService();
    mailchimp.setOrganizationId(organizationId);
    const oldTags = await this.stageMailchimpTags(organizationBefore, mailchimp);
    mailchimp.clearStagedTags();
    const newTags = await this.stageMailchimpTags(organizationAfter, mailchimp);

    if (!isEqual(oldTags, newTags)) {
      await mailchimp.updateTags();
    }
  }

  async handleAddedUsers() {
    const beforeUsersIds = Object.keys(this.snapshot.before.get('users'));
    const afterUsersIds = Object.keys(this.snapshot.after.get('users'));
    const addedUsersIds = afterUsersIds.filter(userId => !beforeUsersIds.includes(userId));

    if (addedUsersIds.length) {
      return Promise.all(
        addedUsersIds.map(uid =>
          Promise.all([
            UsersService.addOrganizationAccess(uid, this.snapshot.after.ref),
            LogsService.log(UsersService.userRef(uid), 'user.addedOrganizationAccess', {
              organizationId: this.snapshot.after.id,
            }),
          ])
        )
      );
    }
    return;
  }

  async handleRemovedUsers() {
    const beforeUsersIds = Object.keys(this.snapshot.before.get('users'));
    const afterUsersIds = Object.keys(this.snapshot.after.get('users'));
    const removedUsersIds = beforeUsersIds.filter(userId => !afterUsersIds.includes(userId));

    if (removedUsersIds.length) {
      const usersUpdate = removedUsersIds.map(uid =>
        UsersService.removeOrganizationAccess(uid, this.snapshot.after.ref)
      );

      return Promise.all([
        organizationsService.notifyRemovedUsers(this.snapshot.after, removedUsersIds),
        Promise.all(usersUpdate),
        LogsService.log(this.snapshot.after.ref, 'organization.memberRemoved', {removedUsersIds}),
      ]);
    }

    return;
  }

  async handleRemovedConnections() {
    const beforeConnectionIds = Object.keys(this.snapshot.before.get('connections'));
    const afterConnectionIds = Object.keys(this.snapshot.after.get('connections'));
    const removedConnectionsIds = beforeConnectionIds.filter(
      connectionId => !afterConnectionIds.includes(connectionId)
    );

    if (removedConnectionsIds.length) {
      return Promise.all(
        removedConnectionsIds.map(id => accountsService.removeOrganization(id, this.context.params.id))
      );
    }

    return;
  }

  async handleDetailsChange() {
    return subscriptionService.updateOrganizationDetails(this.snapshot.after);
  }

  /**
   * This function listens to every change in the organization and:
   * 1) Updates Zoho billing contacts if they changed
   * 2) Calculates billing addons and updates Firestore if they changed
   * 3) Updates Zoho subscription if the plan or addons changed
   */
  async correctBilling() {
    const orgBefore: OrganizationDocument = this.snapshot.before.data() as OrganizationDocument;
    const org: OrganizationDocument = this.snapshot.after.data() as OrganizationDocument;

    if (!org.usersData) {
      return;
    }

    // Update Zoho billing contacts if they changed
    if (orgBefore.billing.users && !isEqual(orgBefore.billing.users, org.billing.users)) {
      const userEmails: string[] = [];
      const organization = this.snapshot.after.data() as OrganizationDocument;

      if (organization.usersData) {
        for (const uid of org.billing.users) {
          const userData = organization.usersData.find(u => u.uid === uid);
          if (userData) {
            userEmails.push(userData.email as string);
          }
        }
      }

      await (subscriptionService as SubscriptionsService).setSubscriptionContacts(
        org.billing.customerId,
        org.billing.subscriptionId,
        userEmails
      );
    }

    // Calculate billing
    const pricing = await subscriptionService.getPricing();
    const billing = calculateBilling(org as any as Organization, pricing);

    // Set billing addons, using the account addon that matches the plan
    const addonsNew: any = {};
    for (const addon of pricing.addons) {
      // Reset all addons
      addonsNew[addon.id] = 0;
    }

    addonsNew.member += billing.addons.members;
    addonsNew.spreadsheets += billing.addons.spreadsheets;

    addonsNew[billing.plan.accountAddonId] += billing.addons.accounts;
    addonsNew[billing.plan.locationAddonId ?? 'location'] += billing.addons.businessLocations;

    addonsNew[billing.plan.dataSourceAddonId] += billing.addons.dataSources;

    const didAddonsChange = !isEqual(addonsNew, org.billing.addons);

    // For monthly plans update Zoho end-of-term if the plan code or addons changed.
    // For yearly plans update Zoho immediately if the plan code changed.
    // Otherwise, update Zoho end-of-term for addon changes.

    const isPlanChanged = orgBefore.billing.planCode !== org.billing.planCode;
    const isPlanChanged23 = !orgBefore.billing.planCode.includes('23') && org.billing.planCode.includes('23');
    const isYearly = orgBefore.billing.planCode.indexOf('YRLY') > -1 || org.billing.planCode.indexOf('YRLY') > -1;
    // When migrating from old plans to 2023 plans, do not prorate.
    const forceImmediateUpdate = isYearly && isPlanChanged && !isPlanChanged23;

    if (isPlanChanged || didAddonsChange) {
      // Handle only the latest event
      const isLatestUpdate = await this.lockEvent('zohoBillingUpdate');
      if (!isLatestUpdate) {
        return;
      }

      // Update billing addons in Firestore if they changed
      if (didAddonsChange) {
        const body = {'billing.addons': addonsNew};
        console.log('Updating addons in Firestore', this.snapshot.after.id, body);
        await organizationsService.update(this.snapshot.after.id, body);
      }

      // Update Zoho
      org.billing.addons = addonsNew;
      const addons = await organizationsService.getZohoAddons(org.billing);
      console.log(
        'Subscription addon updates to make (organization on-write)',
        this.snapshot.after.id,
        forceImmediateUpdate,
        addons
      );
      await subscriptionService.update(
        this.snapshot.after,
        addons,
        forceImmediateUpdate,
        'Automated - Plan or addons changed'
      );
    }

    // Notify support when a customer switches to Enterprise
    if (isPlanChanged && org.billing.planCode.indexOf('ENT') > -1) {
      const emailsEnterprise = [
        'support@powermyanalytics.com',
        'morgan.jones@powermyanalytics.com',
        'brian.diloreto@powermyanalytics.com',
      ];
      const emailSubstitutions = {
        'ORG-ID': this.snapshot.after.id,
        'ORG-NAME': org.name || 'Unnamed',
      };
      await emailsService.sendEmails('hub', 'enterprisePlan', emailsEnterprise, emailSubstitutions);
    }

    // Track plan changes in GA
    if (isPlanChanged) {
      const planChangeDescription =
        organizationsService.getBillingPlanChangeDescription(orgBefore.billing.planCode, org.billing.planCode) +
        ` (${orgBefore.billing.planCode} -> ${org.billing.planCode})`;

      await Analytics.event(null, null, this.snapshot.after.id, {
        category: 'Billing',
        action: 'Plan change',
        label: planChangeDescription,
        value: billing.totalCost,
      });
    }
  }
}

const onWrite = new OnWriteOrganization();

export const onWriteOrganization = functions.firestore
  .document('organizations/{id}')
  .onWrite(onWrite.init.bind(onWrite));
