import * as functions from 'firebase-functions';
import {OrganizationDocument, SubscriptionPlan} from '../../../../shared/types/organization';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';
import {emailsService, notificationsService, organizationsService, subscriptionService} from '../../services';

export async function organizationCron() {
  await manageLifecycle();
  await manageIntegrationsTrial();
}

async function manageLifecycle() {
  // Notify organizations throughout the lifecycle of their subscription
  const trialDays = 14;
  const trialDaysWarn = 2;
  const daysLifeCyclePointA = 60;

  const organizations = await organizationsService.listActive();

  await Promise.all(
    organizations.map(async orgSnapshot => {
      const organization = orgSnapshot.data() as OrganizationDocument;
      const organizationRef = orgSnapshot.ref;

      const now = new Date();
      const trialBeginDate = new Date(organization.createdAt.toDate().getTime());
      const trialEndDate = new Date(trialBeginDate.getTime());
      const trialWarnDate = new Date(trialBeginDate.getTime());
      const lifecyclePointA = new Date(trialBeginDate.getTime());
      trialEndDate.setDate(trialEndDate.getDate() + trialDays);
      trialWarnDate.setDate(trialWarnDate.getDate() + (trialDays - trialDaysWarn));
      lifecyclePointA.setDate(lifecyclePointA.getDate() + daysLifeCyclePointA);

      // When support set the trial begin date in the future, don't do anything
      const trialTime = now.getTime() - trialBeginDate.getTime();
      if (trialTime < 0) {
        return;
      }

      const trialWarnTime = now.getTime() - trialWarnDate.getTime();
      const trialEndTime = now.getTime() - trialEndDate.getTime();
      const trialLifecyclePointATime = now.getTime() - lifecyclePointA.getTime();

      if (trialTime <= dayTime) {
        await notificationsService.notifyGeneric(organizationRef, 'Free trial started', 'trialStarted');
      } else if (trialWarnTime > 0 && trialWarnTime <= dayTime) {
        await notificationsService.notifyGeneric(organizationRef, 'Free trial ends in 2 days', 'trialEnding');
      } else if (trialEndTime > 0 && trialEndTime <= dayTime) {
        await notificationsService.notifyGeneric(organizationRef, 'Free trial expired', 'trialEnded');
      } else if (trialLifecyclePointATime > 0 && trialLifecyclePointATime <= dayTime) {
        await notificationsService.notifyGeneric(
          organizationRef,
          'Switch to yearly plan and save over 16%',
          'planYearly'
        );
      }

      return;
    })
  );
}

async function manageIntegrationsTrial() {
  // Manage trial period for integrations, updating trial status and sending notifiations via hub and email
  const trialDays = 14;
  const trialDaysWarn = 2;

  // Get pricing plans
  const {plans} = await subscriptionService.getPricing();

  // Get organizations with integrations
  const organizations: FirebaseFirestore.DocumentData[] = await organizationsService.listActiveWithIntegration();

  // Handle every organization in 'trial' status
  await Promise.all(
    organizations.map(async orgSnapshot => {
      const organizationId = orgSnapshot.id;
      const org = orgSnapshot.data() as OrganizationDocument;
      const today = new Date();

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

          if (today.getTime() - usedFirst.getTime() <= 1000 * 60 * 60 * 24) {
            // First used in previous 24 hours
            isTrialStarted = true;
          } else if (today.getTime() > dateEndTrial.getTime()) {
            // Trial period is over so make integration live
            await organizationsService.updateIntegrationStatus(organizationId, integrationType, 'live');
            isTrialEnded = true;
          } else if (
            today.getTime() - dateEndTrialWarn.getTime() > 0 &&
            today.getTime() - dateEndTrialWarn.getTime() <= 1000 * 60 * 60 * 24
          ) {
            isTrialEnding = true;
            trialDaysRemaining = Math.ceil((dateEndTrial.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          }

          // Notify organization users via hub and email, excluding 'agency' and 'enterprise' plans since they include integrations
          const plan = plans.find(
            p => p.monthlyCode === org.billing.planCode || p.yearlyCode === org.billing.planCode
          ) as SubscriptionPlan;
          if (plan && (plan.id === 'agency' || plan.id === 'enterprise')) {
            return;
          }

          if (isTrialStarted || isTrialEnding || isTrialEnded) {
            console.log(
              'Trial status notification',
              orgSnapshot.id,
              org.billing.planCode,
              isTrialStarted ? 'started' : '',
              isTrialEnding ? 'ending' : '',
              isTrialEnded ? 'ended' : ''
            );
          }

          if (org.usersData) {
            const emailAddresses = org.usersData.map(u => u.email as string);

            if (isTrialStarted) {
              const emailSubstitutions = {
                'TRIAL-DATE-END': toShortISO(dateEndTrial),
              };

              const hubNotification = await emailsService.sendEmails(
                integrationType,
                'trialStarted',
                emailAddresses,
                emailSubstitutions
              );
              if (hubNotification !== '') {
                await notificationsService.notifyGeneric(
                  organizationsService.organizationRef(organizationId),
                  hubNotification
                );
              }
            }

            if (isTrialEnding) {
              const emailSubstitutions = {
                'TRIAL-DATE-END': toShortISO(dateEndTrial),
                'TRIAL-DAYS-REMAINING': trialDaysRemaining.toString(),
              };

              const hubNotification = await emailsService.sendEmails(
                integrationType,
                'trialEnding',
                emailAddresses,
                emailSubstitutions
              );
              if (hubNotification !== '') {
                await notificationsService.notifyGeneric(
                  organizationsService.organizationRef(organizationId),
                  hubNotification
                );
              }
            }

            if (isTrialEnded) {
              const emailSubstitutions = {
                'ORG-ID': organizationId,
              };

              const hubNotification = await emailsService.sendEmails(
                integrationType,
                'trialEnded',
                emailAddresses,
                emailSubstitutions
              );
              if (hubNotification !== '') {
                await notificationsService.notifyGeneric(
                  organizationsService.organizationRef(organizationId),
                  hubNotification
                );
              }
            }
          }
        }
      }
    })
  );
}

const opts: functions.RuntimeOptions = {
  memory: '1GB',
};

export const cronUpdateOrganization = functions
  .runWith(opts)
  .pubsub.schedule('0 23 * * *')
  .timeZone('US/Eastern')
  .onRun(() => organizationCron());
