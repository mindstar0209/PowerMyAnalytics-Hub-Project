import * as httpErrors from 'http-errors';
import {CollectionReference, QueryDocumentSnapshot, DocumentSnapshot, FirebaseFirestore, WhereFilterOp} from '@firebase/firestore-types';
import {arrayToAsyncGenerator, mapAsyncGenerator} from '@pma/shared/utils/generator/generator';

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

  async *listBy(key: string, operator: WhereFilterOp, value: any, pageSize=100): AsyncGenerator<{id: string} & T> {
    let lastVisible: QueryDocumentSnapshot<any> | null = null;

    while (true) {
      let query = this.collection.where(key, operator, value).limit(pageSize);
      if (lastVisible) {
        query = query.startAfter(lastVisible);
      }

      const snapshot = await query.get();
      const docs = arrayToAsyncGenerator(snapshot.docs);
      yield* mapAsyncGenerator(docs, doc => ({id: doc.id, ...doc.data()}));

      if (snapshot.docs.length < pageSize) {
        return; // Last page / No more documents or no documents at all
      }

      lastVisible = snapshot.docs[snapshot.docs.length - 1];
    }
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
