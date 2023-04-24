import * as cors from 'cors';
import * as express from 'express';
import * as functions from 'firebase-functions';
import {errorMiddleware} from '../middlewares/error.middleware';
import {anyAuthMiddleware} from '../middlewares/auth.middleware';
import {BadRequestError} from '../../utils/errors/errors';
import {importer, tasker} from '../../connectors';
import {GoogleAccount} from '../../connectors/google/google.oauth';

const app = express();
app.use(cors({origin: true, credentials: true})); // Automatically allow cross-origin requests
app.use(anyAuthMiddleware); // Add authorization

app.get('/backfill', async (req: express.Request, res: express.Response) => {
  console.info({url: req.url, authorization: req.headers.authorization});

  const importId = req.query.importId as string;
  const start = req.query.start as string;
  const end = req.query.end as string;

  if (!importId || !start || !end) {
    throw new BadRequestError('Must send `importId`, `start`, `end` parameters');
  }

  const account = {id: importId} as GoogleAccount;
  const dateRange = {start, end};
  const queries = importer.queries(account);

  const tasks = importer.getAccountTasks(account, dateRange, queries, false);
  console.log('GA import tasks:', tasks);
  await tasker.create(tasks);

  res.status(200).json({
    message: 'Successfully created backfill task',
  });
});

app.use(errorMiddleware); // Handle errors

// Expose Express API as a single Cloud Function:
export const gaImportsHttp = functions.https.onRequest(app);
