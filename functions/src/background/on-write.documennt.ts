import { diff } from 'deep-object-diff';
import { Change, EventContext } from 'firebase-functions';
import { DocumentSnapshot } from 'firebase-functions/lib/providers/firestore';
import { isEqual, pick } from 'lodash';

export abstract class OnWriteDocument {

  protected snapshot!: Change<DocumentSnapshot>;
  protected context!: EventContext;
  protected abstract entity: string = 'Document';
  protected abstract onUpdateFieldsTriggers: Array<string> = [];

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
    const onUpdate = !isEqual(pick(snapshot.before.data(), this.onUpdateFieldsTriggers), pick(snapshot.after.data(), this.onUpdateFieldsTriggers));

    if (onCreate) {
      console.log(`[${this.entity} Created]`, {snapshot: snapshot.after.data(), context});
      return this.onCreate();
    }

    if (onDelete) {
      console.log(`[${this.entity} Deleted]`, {snapshot: snapshot.before.data(), context});
      return this.onDelete();
    }

    if (onUpdate) {
      console.log(`[${this.entity} Updated]`, {difference: diff(snapshot.before.data()!, snapshot.after.data()!), context});
      return this.onUpdate();
    }

    return Promise.resolve();
  }

  /**
   * On create document
   */
  abstract onCreate(): Promise<any>;

  /**
   * On Update document
   */
  abstract onUpdate(): Promise<any>;

  /**
   * On Delete document
   */
  abstract onDelete(): Promise<any>;

}
