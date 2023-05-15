import {admin} from './firebase';
import {taskerApp} from './background/tasker/tasker';

async function main() {
  const ref = admin.database(taskerApp).ref().child('tasks/queue');
  await ref.once('value');
}

main()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
