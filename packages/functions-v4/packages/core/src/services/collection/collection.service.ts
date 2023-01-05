import * as httpErrors from 'http-errors';
import {CollectionReference, DocumentSnapshot, FirebaseFirestore} from '@firebase/firestore-types';

export class CollectionService<T = any> {
  firestore!: FirebaseFirestore;
  collection!: CollectionReference<T>;

  constructor(private collectionId: string) {}

  initFirebase(firestore: FirebaseFirestore) {
    this.firestore = firestore;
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

  ref(id: string) {
    return this.collection.doc(id);
  }

  async get<R extends Partial<T>>(id: string) {
    const snapshot = await this.ref(id).get();

    if (!snapshot.exists) {
      throw new httpErrors.NotFound('Document does not exist');
    }

    return snapshot as DocumentSnapshot<R & T>;
  }

  update<R = Partial<T>>(id: string, doc: R) {
    return this.ref(id).update(doc as any);
  }

  create<R = Partial<T>>(id: string | null, doc: R) {
    if (id === null) {
      return this.collection.add(doc as any);
    }

    return this.ref(id).set(doc as any);
  }
}
