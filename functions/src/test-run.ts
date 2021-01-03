import {admin} from '../firebase';

async function main() {
  const ref = admin.database().ref().child('tasks/queue');
  await ref.once('value');
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });



