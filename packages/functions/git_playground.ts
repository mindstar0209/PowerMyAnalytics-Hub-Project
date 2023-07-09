/* Rules for git_playground.ts:
  USE THIS FILE WITH CAUTION

  This file is for sharing playground scripts for future reference and usage.

  - when using this file:
    - uncomment the desired block section and read the comments before running
    - look for the editable parameters and edit as needed

  - when adding new section:
    - add a START and END tags with '-'s to mark the entire section
    - add a top comment to describe the section and its purpose
    - put the entire code inside a comment block
    - for unique libraries - explain their function and usage
    - explain briefly what the code does
    - remove all unused imports and code
    - update package.json appropriately in the dev section
    - for commented code - explain how to use if needed
    - push only working as intended code
    - add more sections as needed leaving the top section as is for example

  -when adding new rules:
    - apply the new rules to the first script, so it will be a valid example
    - add/edit rules as needed and update the team

  USE THIS FILE WISELY
 */

// ----------------------------------- START  ----------------------------------
/*
// update firebase organizations documents field - (lastPaymentDate) with the last payment date from zoho subscriptions
import {organizationsService, subscriptionService} from './src/services';
import {TransactionType} from '@pma/shared/lib/interfaces/zoho-subscriptions.interface';
import {OrganizationDocumentBilling} from '@pma/shared/lib/types/organization';
import {admin} from './src/firebase';
import {DateTime} from 'luxon';
const blueBird = require('bluebird'); // bluebird is used for concurrency
const test = 'test';// custom function to wait for a specific amount of time
export function wait(ms: number) {
  console.log('waiting for: ', ms);
  return new Promise(resolve => setTimeout(resolve, ms));
}
const main = async () => {
  console.log('starting');
  const organizations = await organizationsService.listActive();
  let count = 0;
  const fieldName = 'lastPaymentDate'; // PARAMETER - the field name to update
  await blueBird.map(
    organizations,
    async (orgSnapshot: any) => {
      count++;
      if (count % 100 === 0) {
        console.log(`handling org #: ${count}/${organizations.length}`);
      }
      const billing: OrganizationDocumentBilling = orgSnapshot.get('billing');

      const transactionType: TransactionType = 'All';
      let success = false;
      const orgDoc = await admin.firestore().collection('organizations').doc(orgSnapshot.id).get();

      // @ts-ignore
      if (
        orgDoc &&
        orgDoc.exists &&
        `${fieldName}` in (orgDoc.data() || []) // choosing desired field named lastPaymentDate - PARAMETER
        // || (orgDoc.id !== 'LythOlpWZHzQFv6XPeRV' && orgDoc.id !== '02xyzfFB4sF9xSi9tZSD') // uncomment to skip specific organizations - PARAMETER
      ) {
        //console.log('lastPaymentDate exists, skipping update for organization: ', orgSnapshot.id); // uncomment to print skipped organizations with lastPaymentDate field in their document
        return null;
      }
      let retry = 0;
      while (!success) {
        try {
          const transactions = await subscriptionService.getCustomerTransactions(billing.customerId, transactionType);
          let lastTransaction = transactions.filter(({type, status}) => status === 'success' && type === 'payment')[0];
          console.log('lastTransaction', lastTransaction);
          if (!lastTransaction) {
            console.log('no last transaction for organization: ', orgSnapshot.id);
          }
          console.log(
            `going to update organization's ${fieldName} for organization: ${orgSnapshot.id} - count ${count}`
          );
          try {
            await organizationsService.updateLastPaymentDate(
              orgSnapshot.id,
              DateTime.fromFormat(lastTransaction ? lastTransaction.date : '1970-01-01', 'yyyy-MM-dd').toJSDate()
            );
            console.log(
              'updated organization: ',
              orgSnapshot.id,
              'date: ',
              DateTime.fromFormat(lastTransaction ? lastTransaction.date : '1970-01-01', 'yyyy-MM-dd').toJSDate()
            );
          } catch (e) {
            console.error(`failed to update org: ${orgSnapshot.id} - ${e}`);
          }
          success = true;
          console.log('success update:', `${count}/${organizations.length}`);
          // uncomment this and edit org id, to choose only one organization and add your desired application
          // if (orgSnapshot.id !== 'cAjMfA0HcIqc9NKUL89y' ){
          //   // console.log('skipping this', orgSnapshot.id);
          //   return null;
          // }
          // uncomment to check if live and no payment method exists or not and prints the organization id
          // if (organization.billing.status === 'live' && !organization.billing.paymentMethod) {
          //   console.log('Organization without payment method', orgSnapshot.id);
          // } else {
          //   console.log('Organization with payment method', orgSnapshot.id);
          // }
        } catch (e) {
          if (retry > 5) {
            console.error(`failed to fetch org: ${orgSnapshot.id} - ${e}`);
            success = true;
          } else {
            await wait(10 * 2 ** (++retry + 5));
          }
        }
      }
      return null;
    },
    {concurrency: 5}
  );
};

main();
 */
// ------------------------------------ END ------------------------------------
