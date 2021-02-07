import * as functions from 'firebase-functions';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {NotificationsService} from '../../services/notifications/notifications.service';
import {EmailsService} from '../../services/emails.service';
import {OrganizationDocument, SubscriptionPlan} from '../../../../shared/types/organization';
import {toShortISO} from '../../../../shared/utils/date/date';
import {subscriptionService} from '../../services/subscriptions/zoho.service';

export async function organizationCron() {
  await manageIntegrationsTrial();
}

async function manageIntegrationsTrial() {
  // Manage trial period for integrations, updating trial status and sending notifiations via hub and email
  const trialDays = 14;
  const trialDaysWarn = 2;

  // Get pricing plans
  const {plans} = await subscriptionService.getPricing();

  // Get organizations with integrations
  const organizations: FirebaseFirestore.DocumentData[] = await OrganizationsService.listActiveWithIntegration();

  // Handle every organization in 'trial' status
  await Promise.all(organizations.map(async (orgSnapshot) => {
    const organizationId = orgSnapshot.id;
    const org = orgSnapshot.data() as OrganizationDocument;
    const today = new Date();

    // Exclude organizations with an 'agency' plan since that plan includes integrations
    const plan = plans.find(p => p.monthlyCode === org.billing.planCode || p.yearlyCode === org.billing.planCode) as SubscriptionPlan;
    if (plan && plan.id === 'agency') {
      return;
    }

    if (org.integrations) {
      for (const [integrationType, integration] of Object.entries(org.integrations)) {
        if (integration.status !== 'trial') {
          continue;
        }

        let isTrialStarted = false;
        let isTrialEnded = false;
        let isTrialEnding = false;
        let trialDaysRemaining = 0;

        const usedFirst = integration.usedFirst.toDate();
        const dateEndTrial = new Date(usedFirst.getTime());
        const dateEndTrialWarn = new Date(usedFirst.getTime());
        dateEndTrial.setDate(dateEndTrial.getDate() + trialDays);
        dateEndTrialWarn.setDate(dateEndTrialWarn.getDate() + (trialDays - trialDaysWarn));

        if (today.getTime() - usedFirst.getTime() <= 1000 * 60 * 60 * 24) { // First used in previous 24 hours
          isTrialStarted = true;
        } else if (today.getTime() > dateEndTrial.getTime()) {
          // Trial period is over so make integration live
          await OrganizationsService.updateIntegrationStatus(organizationId, integrationType, 'live');
          isTrialEnded = true;
        } else if (today.getTime() - dateEndTrialWarn.getTime() > 0 && today.getTime() - dateEndTrialWarn.getTime() <= 1000 * 60 * 60 * 24) {
          isTrialEnding = true;
          trialDaysRemaining = Math.ceil((dateEndTrial.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        }
        
        // Notify organization users via hub and email

        if (org.usersData) {
          const emailAddresses = org.usersData.map(u => u.email as string);

          if (isTrialStarted) {
            const emailSubstitutions = {
              'TRIAL-DATE-END': toShortISO(dateEndTrial)
            };
            
            const hubNotification = await EmailsService.sendEmails(integrationType, 'trialStarted', emailAddresses, emailSubstitutions);
            if (hubNotification !== '') {
              await NotificationsService.notifyGeneric(OrganizationsService.organizationRef(organizationId), hubNotification);
            }
          }

          if (isTrialEnding) {
            const emailSubstitutions = {
              'TRIAL-DATE-END': toShortISO(dateEndTrial),
              'TRIAL-DAYS-REMAINING': trialDaysRemaining.toString()
            };

            const hubNotification = await EmailsService.sendEmails(integrationType, 'trialEnding', emailAddresses, emailSubstitutions);     
            if (hubNotification !== '') {
              await NotificationsService.notifyGeneric(OrganizationsService.organizationRef(organizationId), hubNotification);
            }
          }

          if (isTrialEnded) {
            const emailSubstitutions = {
              'ORG-ID': organizationId
            };

            const hubNotification = await EmailsService.sendEmails(integrationType, 'trialEnded', emailAddresses, emailSubstitutions);     
            if (hubNotification !== '') {
              await NotificationsService.notifyGeneric(OrganizationsService.organizationRef(organizationId), hubNotification);
            }
          }
        }
      }
    }
  }));
}

export const cronUpdateOrganization = functions.pubsub.schedule('0 23 * * *').timeZone('US/Eastern').onRun(() => organizationCron());
