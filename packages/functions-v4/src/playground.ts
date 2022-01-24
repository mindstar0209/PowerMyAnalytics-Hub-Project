import {admin} from '@pma-functions/core/src/firebase';

async function main() {
  await admin.database().ref('scheduler').remove();
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
