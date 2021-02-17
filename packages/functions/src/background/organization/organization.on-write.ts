import * as functions from 'firebase-functions';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {OnWriteDocument} from '../on-write.documennt';
import {AccountsService} from '../../services/accounts.service';
import {LogsService} from '../../services/logs/logs.service';
import {UsersService} from '../../services/users.service';
import {OrganizationDocument, OrganizationDocumentBilling, SubscriptionPlan} from '../../../../shared/types/organization';
import {isEqual} from 'lodash';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {MailchimpListService} from '../../services/mailchimp.service';
import {subscriptionService, ZohoSubscriptionsService} from '../../services/subscriptions/zoho.service';

class OnWriteOrganization extends OnWriteDocument {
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
      handler: this.handleTagsChange.bind(this)
    }
  ];

  async onCreate(): Promise<any> {
    return Promise.all([
      super.onCreate(),
      OrganizationsService.patchUsersData(this.snapshot.after),
    ]);
  }

  async onUpdate(): Promise<any> {
    return this.correctBilling();
  }

  /**
   * 1. Whenever the users property is changed, refresh `usersData`.
   * 2. If some users has been removed, notify them
   */
  async onUpdateUsers() {
    return OrganizationsService.patchUsersData(this.snapshot.after);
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
      plan: [billing.planCode]
    };

    Object.values(connections).forEach((connection: any) => {
      tags[connection.type] = ['auth'];
      tags['progress'] = ['auth'];
    });

    Object.values(connections).forEach((connection: any) => {
      if (Object.keys(connection.usage).length > 0) {
        tags['progress'] = ['report'];
        tags[connection.type] = ['report'];
        Object.keys(connection.usage).forEach(usageKey => tags[usageKey] = ['report']);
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

    const mailchimp = new MailchimpListService();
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
      return Promise.all(addedUsersIds.map(uid => Promise.all([
        UsersService.addOrganizationAccess(uid, this.snapshot.after.ref),
        LogsService.log(UsersService.userRef(uid), 'user.addedOrganizationAccess')
      ])));
    }
    return;
  }

  async handleRemovedUsers() {
    const beforeUsersIds = Object.keys(this.snapshot.before.get('users'));
    const afterUsersIds = Object.keys(this.snapshot.after.get('users'));
    const removedUsersIds = beforeUsersIds.filter(userId => !afterUsersIds.includes(userId));

    if (removedUsersIds.length) {
      const usersUpdate = removedUsersIds.map(uid => UsersService.removeOrganizationAccess(uid, this.snapshot.after.ref));

      return Promise.all([
        OrganizationsService.notifyRemovedUsers(this.snapshot.after, removedUsersIds),
        Promise.all(usersUpdate),
        LogsService.log(this.snapshot.after.ref, 'organization.memberRemoved')
      ]);
    }

    return;
  }

  async handleRemovedConnections() {
    const beforeConnectionIds = Object.keys(this.snapshot.before.get('connections'));
    const afterConnectionIds = Object.keys(this.snapshot.after.get('connections'));
    const removedConnectionsIds = beforeConnectionIds.filter(connectionId => !afterConnectionIds.includes(connectionId));

    if (removedConnectionsIds.length) {
      return Promise.all(removedConnectionsIds.map(id => AccountsService.removeOrganization(id, this.context.params.id)));
    }

    return;
  }

  async handleDetailsChange() {
    return subscriptionService.updateOrganizationDetails(this.snapshot.after);
  }

  /**
   * This function listens to every change in the organization and corrects the number of addons to match usage
   */
  async correctBilling() {
    const orgBefore: OrganizationDocument = this.snapshot.before.data() as OrganizationDocument;
    const org: OrganizationDocument = this.snapshot.after.data() as OrganizationDocument;
    if (!org.usersData) {
      return;
    }
    const members = org.usersData.filter(u => u.email && !u.email.endsWith('@powermyanalytics.com')).length;
    let businesses = 0;
    const dataSources: Dictionary<number> = {};
    for (const con of Object.values(org.connections)) {
      for (const [connector, usage] of Object.entries(con.usage)) {
        const useLen = Object.keys(usage as any).length;
        if (useLen === 0) {
          continue;
        }
        if (!(connector in dataSources)) {
          dataSources[connector] = 0;
        }
        if (connector !== 'google_mybusiness') {
          dataSources[connector] += useLen;
        } else {
          businesses += useLen;
        }
      }
    }

    const planCode = (org.billing as any).planCode;

    const {plans} = await subscriptionService.getPricing();
    const plan = plans.find(p => p.monthlyCode === planCode || p.yearlyCode === planCode) as SubscriptionPlan;
    if (!plan) {
      console.log('No plan, skipping -', planCode);
      return;
    }

    const limitsCalculation = {
      accounts: plan.accounts as number,
      members: plan.members as number,
      businesses: plan.businessLocations as number,
      spreadsheets: plan.spreadsheets as number || 0
    };

    const addonsCalculation: any = {
      account: 0,
      member: 0,
      location: 0,
      accountAgency: 0,
      accountPro: 0,
      accountBiz: 0,
      accountCart: 0,
      spreadsheets: 0
    };

    const accountNumbers = Object.values(dataSources).sort().reverse();
    // Remove accounts covered by plan
    const accountsDiscount: number = plan.accounts === null ? Infinity : plan.accounts as number;
    accountNumbers.forEach((n, i) => {
      if (!plan.dataSources || i < plan.dataSources) {
        accountNumbers[i] = Math.max(0, n - accountsDiscount);
      }
    });
    // Calculate how many extra accounts they need to pay for.
    const accountAddons = accountNumbers.reduce((a, b) => a + b, 0);

    // Use the type of account addon that matches the plan
    limitsCalculation.accounts += accountAddons;

    switch (planCode.split('-')[0]) {
      case 'CART':
        addonsCalculation.accountCart += accountAddons;
        break;
      case 'BIZ':
        addonsCalculation.accountBiz += accountAddons;
        break;
      case 'PRO':
        addonsCalculation.accountPro += accountAddons;
        break;
      case 'AGEN':
        addonsCalculation.accountAgency += accountAddons;
        break;
    }

    while (limitsCalculation.members < members) {
      addonsCalculation.member += 1;
      limitsCalculation.members += 1;
    }
    while (limitsCalculation.businesses < businesses) {
      addonsCalculation.location += 1;
      limitsCalculation.businesses += 1;
    }

    // The spreadsheet addon is billable when the lastUsed date is within the current billing period and when the integration status is 'live'
    const planIncludesSpreadsheet = plan.spreadsheets && plan.spreadsheets === 1;

    if (!planIncludesSpreadsheet && org.integrations && org.integrations.sheets) {
      const integrationStatus = org.integrations.sheets.status;
      const integrationUsedLast = org.integrations.sheets.usedLast.toDate();

      if (integrationStatus === 'live') {
        let lastPeriodEnd = new Date('2020-01-01');
        if (org.billing.lastBilling && org.billing.lastBilling.date) {
          lastPeriodEnd = org.billing.lastBilling.date.toDate();
        }

        if (integrationUsedLast.getTime() > lastPeriodEnd.getTime()) {
          addonsCalculation.spreadsheets = 1;
        }
      }
    }

    // Update billing addons in Firestore if they changed
    const isSame = Object.keys(org.billing.addons).length === 0 && Object.values(addonsCalculation).every(a => a === 0);
    if (!isEqual(addonsCalculation, org.billing.addons) && !isSame) {
      const body = {
        'billing.addons': addonsCalculation
      };
      console.log('Updating', body);
      await OrganizationsService.update(this.snapshot.after.id, body);
    }

    // Handle change in billing contacts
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

      await (subscriptionService as ZohoSubscriptionsService).setSubscriptionContacts(org.billing.customerId, org.billing.subscriptionId, userEmails);
    }

    // Update the Zoho subscription if the plan code or addons changed
    if (orgBefore.billing.planCode === org.billing.planCode && isEqual(addonsCalculation, org.billing.addons)) {
      return;
    }

    const {addons, limits} = await OrganizationsService.getAddonsLimits(org.billing);
    await OrganizationsService.update(this.snapshot.after.id, {['billing.limits']: limits});
    return subscriptionService.updateForOrganization(this.snapshot.after, addons);
  }
}


const onWrite = new OnWriteOrganization();

export const onWriteOrganization = functions.firestore
  .document('organizations/{id}')
  .onWrite(onWrite.init.bind(onWrite));
