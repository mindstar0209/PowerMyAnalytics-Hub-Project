import * as functions from 'firebase-functions';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {OrganizationDocument} from '../../../../shared/types/organization';
import {chunkArray} from '../../../../shared/utils/chunk-array/chunk-array';
import {accountsService, organizationsService} from '../../services';

export async function accountUsageCron() {
  const organizations = await organizationsService.listActive();

  // Usage accumulator
  const accountUsage: Dictionary<Dictionary<Dictionary<string>>> = {}; // account -> connector -> usage key -> val
  const accountOrganizations: Dictionary<Array<FirebaseFirestore.DocumentReference>> = {}; // account -> connector -> usage key -> val

  organizations.forEach(orgSnap => {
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
        return accountsService.update(accountId, {
          organizations: accountOrganizations[accountId],
          usage,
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
