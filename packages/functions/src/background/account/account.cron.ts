import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {OrganizationDocument} from '../../../../shared/types/organization';
import {chunkArray} from '../../../../shared/utils/chunk-array/chunk-array';
import {accountsService, organizationsService} from '../../services';
import functions = require('firebase-functions');

/** Update the account usage only from live orgs.
 * Without this function, for example, let say that account is connected with two organizations,
 * if one org have usage with 100 sub-accounts and other have usage with 2 sub-accounts,
 * and now the first organization is changing to inactive,
 * the account usage will remain ~100,
 * and we will run tasks for all of them for nothing **/
export async function accountUsageCron() {
  const organizations = await organizationsService.listActive();

  // Usage accumulator
  const accountUsage: Dictionary<Dictionary<Dictionary<string>>> = {}; // account -> connector -> usage key -> val
  const accountOrganizations: Dictionary<Array<FirebaseFirestore.DocumentReference>> = {}; // account -> organizations ref array

  organizations.forEach(orgSnap => {
    if (orgSnap.id === '8oSVQFHbqjYU4rLALDAz') {
      // Skip this PMA dev organization's accounts
      return;
    }
    const org = orgSnap.data() as OrganizationDocument;
    if (org.connections) {
      Object.entries(org.connections).forEach(([accountId, account]) => {
        if (!(accountId in accountUsage)) {
          accountUsage[accountId] = {};
        }
        if (!(accountId in accountOrganizations)) {
          accountOrganizations[accountId] = [];
        }
        accountOrganizations[accountId].push(orgSnap.ref);

        if (account.usage) {
          Object.entries(account.usage).forEach(([connector, usage]) => {
            if (!(connector in accountUsage[accountId])) {
              accountUsage[accountId][connector] = {};
            }
            Object.assign(accountUsage[accountId][connector], usage);
          });
        }
      });
    }
  });

  console.log('Updating', Object.keys(accountUsage).length, 'accounts');

  // Update all accounts
  for (const chunk of chunkArray(Object.entries(accountUsage), 100)) {
    await Promise.all(
      chunk.map(([accountId, usage]) => {
        return accountsService
          .update(accountId, {
            organizations: accountOrganizations[accountId],
            usage,
          })
          .catch(e => {
            console.warn('Error updating account', accountId, e);
          });
      })
    );
  }
}

export const cronUpdateAccountUsage = functions
  .runWith({
    timeoutSeconds: 120,
    memory: '4GB',
    maxInstances: 1,
  })
  .pubsub.schedule('0 23 * * *')
  .timeZone('Europe/London')
  .onRun(() => accountUsageCron());
