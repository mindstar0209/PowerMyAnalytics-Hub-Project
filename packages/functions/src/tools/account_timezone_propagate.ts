import {ProvidersList} from '../connectors';
import {accountsService, organizationsService} from '../services';

async function main() {
  const organizations = new Set(await organizationsService.listActiveIds());
  console.log('Organizations active:', organizations.size);

  for (const provider of ProvidersList) {
    console.log('=======> Provider:', provider.type);

    const accounts = await accountsService.listActiveByProvider(provider.type, organizations);
    const accountsTimezone = accounts.filter(a => a.timezone);
    console.log('Accounts with timezone:', accountsTimezone.length, 'of', accounts.length);

    for (const account of accountsTimezone) {
      // console.log('Account:', provider.type, account.id, account.name);

      await Promise.all(
        (account.organizations || []).map(organizationRef => {
          return organizationRef.update({
            [`connections.${provider.type}-${account.id}.data.timezone`]: account.timezone,
          });
        })
      );
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
