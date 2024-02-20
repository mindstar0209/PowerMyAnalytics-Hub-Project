import {diff} from 'deep-object-diff';
import {Change, EventContext} from 'firebase-functions';
import {DocumentSnapshot} from 'firebase-functions/lib/v1/providers/firestore';
import {isEqual, omit, pick} from 'lodash';
import {events} from '../services/events/events';
import {admin} from '../firebase';
import {wait} from '../../../shared/utils/wait/wait';

interface UpdateTrigger {
  description: string;
  fields: string[];
  handler: CallableFunction;
}

export abstract class OnWriteDocument {
  snapshot!: Change<DocumentSnapshot>;
  context!: EventContext;
  entity = 'Document';

  ignoreTriggerFields = ['createdAt', 'updatedAt'];
  updateFieldsTriggers: Array<UpdateTrigger> = [];

  init(snapshot: Change<DocumentSnapshot>, context: EventContext) {
    // TODO make sure this event is unique
    // Reinforce uniqueness of event
    if (!events.isUnique(context.eventId)) {
      return;
    }

    this.snapshot = snapshot;
    this.context = context;

    return this.determineChange(snapshot, context);
  }

  /**
   * On create document
   */
  async onCreate(): Promise<any> {
    return;
  }

  /**
   * On Update document
   */
  async onUpdate(): Promise<any> {
    return;
  }

  /**
   * On Delete document
   */
  async onDelete(): Promise<any> {
    return;
  }

  /**
   * Determine how to handle the write on the document
   * @param snapshot
   * @param context
   */
  determineChange(snapshot: Change<DocumentSnapshot>, context: EventContext) {
    console.log('Determining change');

    const onCreate = !snapshot.before.exists && snapshot.after.exists;
    const onDelete = snapshot.before.exists && !snapshot.after.exists;

    const beforeData = snapshot.before.data();
    const afterData = snapshot.after.data();

    if (onCreate) {
      console.log(`[${this.entity} Created]`, {snapshot: afterData, context});
      return this.onCreate();
    }

    if (onDelete) {
      console.log(`[${this.entity} Deleted]`, {snapshot: beforeData, context});
      return this.onDelete();
    }

    const onUpdate = !isEqual(omit(beforeData, this.ignoreTriggerFields), omit(afterData, this.ignoreTriggerFields));

    if (onUpdate) {
      console.log(`[${this.entity} Updated]`, {difference: diff(beforeData!, afterData!), context});
      const actions = [this.onUpdate()];

      this.updateFieldsTriggers.forEach(({description, fields, handler}) => {
        if (!isEqual(pick(beforeData, fields), pick(afterData, fields))) {
          console.log(`[${this.entity} Updated]: ${description}`);
          actions.push(handler());
        }
      });

      return Promise.all(actions);
    }

    return Promise.resolve();
  }

  async lockEvent(eventType: string): Promise<boolean> {
    // When there are simultaneous updates to the document, only handle the latest update of a given type
    const documentId = this.snapshot.after.id;
    const eventId = this.context.eventId;
    let isLatestUpdate = true;

    const eventRef = admin.database().ref().child(`events/${this.entity}/${eventType}/${documentId}`);
    await eventRef.set(eventId);
    await wait(2000);

    const snapshot = await eventRef.once('value');
    const eventIdLatest = snapshot.val();

    if (eventIdLatest !== eventId) {
      isLatestUpdate = false;
      console.log('Skipped event handling:', eventType, documentId);
    }

    return isLatestUpdate;
  }
}
