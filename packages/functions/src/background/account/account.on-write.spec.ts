// import {OnWriteAccount} from './account.on-write';
// import {Change, EventContext} from 'firebase-functions';
// import { DocumentSnapshot } from 'firebase-functions/lib/v1/providers/firestore';
// import {tasker} from '../../connectors';
//
//
// describe('Account OnWrite', () => {
//   it('should create tasks when queries change', async () => {
//     const onWrite = new OnWriteAccount();
//
//     const accountId = 'test';
//     const prevAccount: any = {};
//     const newAccount: any = {accounts: [{id: 'act_123'}]};
//
//     onWrite.snapshot = {
//       before: {data: () => prevAccount, exists: true, id: accountId},
//       after: {data: () => newAccount, exists: true, id: accountId}
//     } as Change<DocumentSnapshot>;
//
//     const tasksCreateSpy = spyOn(tasker, 'create').mockImplementation((tasks, ...args) => Promise.resolve(tasks.length));
//     await onWrite.determineChange(onWrite.snapshot, null as unknown as EventContext);
//
//     expect(tasksCreateSpy).toHaveBeenCalledWith(1);
//   });
// });
