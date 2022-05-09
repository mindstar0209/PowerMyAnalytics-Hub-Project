import * as cors from 'cors';
import * as express from 'express';
import * as functions from 'firebase-functions';
import {errorMiddleware} from '../middlewares/error.middleware';
import {anyAuthMiddleware} from '../middlewares/auth.middleware';
import {BadRequestError, UnrecoverableError} from '../../utils/errors/errors';
import {admin} from '../../firebase';
import {DocumentReference, DocumentSnapshot} from '@google-cloud/firestore';
import {ExportDocument} from '../../../../shared/types/exports';
import {tasker} from '../../connectors';
import { UserDocument } from '../../../../shared/types/user';

const app = express();

app.use(cors({origin: true, credentials: true})); // Automatically allow cross-origin requests
app.use(anyAuthMiddleware); // Add authorization

app.post('/export-run/:exportId', async (req: express.Request, res: express.Response) => {
  console.info({url: req.url, authorization: req.headers.authorization});

  const exportId = req.params.exportId;
  if (!exportId) {
    throw new BadRequestError('Must send `exportId` parameter');
  }

  // Get export
  const snapshot: DocumentSnapshot = await admin.firestore().collection('exports').doc(exportId).get();
  if (!snapshot.exists) {
    throw new UnrecoverableError('Export does not exist');
  }

  const exportData = snapshot.data() as ExportDocument;
  exportData.id = snapshot.id;
  console.log('Export destination:', exportData.id, exportData.destination);

  // Verfiy export organization is one of the user's organizations
  const userDocument = req.userSnapshot.data() as UserDocument;
  const userOrganizationIds = userDocument.organizations.map((ref: DocumentReference) => ref.id);
  if (userOrganizationIds.indexOf(exportData.organization.id) === -1) {
    throw new UnrecoverableError('Export does not belong to the user organization');
  }

  // Create task
  const task = {
    refId: exportId,
    collection: 'exports',
    type: exportData.destination,
    priority: true,
    subType: 'imports',
    query: {},
    dates: {start: '2022-01-01', end: '2022-01-01', exclusive: false}
  };

  await tasker.create([task]);

  // Mark the export as running immediately
  await snapshot.ref.update({isRunning: true});

  res.status(201).json({
    message: 'Successfully created export task'
  });
});

app.use(errorMiddleware); // Handle errors

// Expose Express API as a single Cloud Function:
export const exportsHttp = functions.https.onRequest(app);
