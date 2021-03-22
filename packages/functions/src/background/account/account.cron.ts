import * as functions from 'firebase-functions';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {AccountsService} from '../../services/accounts.service';
import {OrganizationDocument} from '../../../../shared/types/organization';
import {chunkArray} from '../../utils/chunk-array/chunk-array';

export async function accountUsageCron() {
  const organizations = await OrganizationsService.listActive();

  // Usage accumulator
  const accountUsage: Dictionary<Dictionary<Dictionary<string>>> = {}; // account -> connector -> usage key -> val

  organizations.forEach(orgSnap => {
    const org = orgSnap.data() as OrganizationDocument;
    if (org.connections) {
      Object.entries(org.connections).forEach(([accountId, account]) => {
        if (!(accountId in accountUsage)) {
          accountUsage[accountId] = {};
        }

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
    await Promise.all(chunk.map(([accountId, usage]) => {
      return AccountsService.setUsage(accountId, usage);
    }));
  }
}

export const cronUpdateAccountUsage = functions.runWith({
  timeoutSeconds: 120,
  memory: '4GB',
  maxInstances: 1
}).pubsub.schedule('0 23 * * *').timeZone('Europe/London').onRun(() => accountUsageCron());
