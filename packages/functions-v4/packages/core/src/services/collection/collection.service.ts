import * as httpErrors from 'http-errors';
import {FirebaseFirestore, CollectionReference} from '@firebase/firestore-types';

export class CollectionService<T = any> {
  collection!: CollectionReference<T>;

  constructor(private collectionId: string) {}

  initFirebase(firestore: FirebaseFirestore) {
    this.collection = firestore.collection(this.collectionId) as any;
  }

  // private notificationsService!: NotificationsService;
  // private subscriptionService!: SubscriptionsService;
  //
  // init(notificationsService: NotificationsService,
  //      subscriptionService: SubscriptionsService) {
  //   this.notificationsService = notificationsService;
  //   this.subscriptionService = subscriptionService;
  // }

  async get(id: string) {
    const snapshot = await this.collection.doc(id).get();

    if (!snapshot.exists) {
      throw new httpErrors.NotFound('Document does not exist');
    }

    return snapshot;
  }

  update<R = Partial<T>>(id: string, doc: R) {
    return this.collection.doc(id).update(doc);
  }

  create<R = Partial<T>>(id: string, doc: R) {
    return this.collection.doc(id).set(doc as any);
  }
}
