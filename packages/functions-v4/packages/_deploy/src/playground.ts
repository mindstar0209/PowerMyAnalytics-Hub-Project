import {storage} from '@pma-functions/core/src/firebase';
import {SchemaMonitor} from '@pma-functions/monitoring/src/monitors/schema.monitor';

async function main() {
  const scheduler = new SchemaMonitor((<any>storage()).bucket());
  await scheduler.monitor({query: {connectorType: 'facebook_ads'}} as any);
}

main()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
