import {diff} from 'deep-object-diff';
import {Change, EventContext} from 'firebase-functions';
import {DocumentSnapshot} from 'firebase-functions/lib/providers/firestore';
import {isEqual, pick, omit} from 'lodash';

interface UpdateTrigger {
  fields: string[];
  handler: Function
}

export abstract class OnWriteDocument {

  protected snapshot!: Change<DocumentSnapshot>;
  protected context!: EventContext;
  protected abstract entity: string = 'Document';

  protected ignoreTriggerFields = ['createdAt', 'updatedAt'];
  protected updateFieldsTriggers: Array<UpdateTrigger> = [];

  protected boundedInit = this.init.bind(this);

  init(snapshot: Change<DocumentSnapshot>, context: EventContext) {
    this.snapshot = snapshot;
    this.context = context;

    return this.determineChange(snapshot, context);
  }

  /**
   * Determine how to handle the write on the document
   * @param snapshot
   * @param context
   */
  private determineChange(snapshot: Change<DocumentSnapshot>, context: EventContext) {
    const onCreate = !snapshot.before.exists && snapshot.after.exists;
    const onDelete = snapshot.before.exists && !snapshot.after.exists;

    const beforeData = snapshot.before.data();
    const afterData = snapshot.after.data();

    const onUpdate = !isEqual(omit(beforeData, this.ignoreTriggerFields), omit(afterData, this.ignoreTriggerFields));

    if (onCreate) {
      console.log(`[${this.entity} Created]`, {snapshot: afterData, context});
      return this.onCreate();
    }

    if (onDelete) {
      console.log(`[${this.entity} Deleted]`, {snapshot: beforeData, context});
      return this.onDelete();
    }

    if (onUpdate) {
      console.log(`[${this.entity} Updated]`, {difference: diff(beforeData!, afterData!), context});
      const actions = [this.onUpdate()];

      this.updateFieldsTriggers.forEach(({fields, handler}) => {
        if (!isEqual(pick(beforeData, this.ignoreTriggerFields), pick(afterData, this.ignoreTriggerFields))) {
          actions.push(handler());
        }
      });

      return Promise.all(actions);
    }

    return Promise.resolve();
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
}
