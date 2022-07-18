import * as cors from 'cors';
import * as express from 'express';
import * as functions from 'firebase-functions';
import {errorMiddleware} from '../middlewares/error.middleware';
import {anyAuthMiddleware} from '../middlewares/auth.middleware';
import {organizationMiddleware} from '../middlewares/organization.middleware';
import {accountMiddleware} from '../middlewares/account.middleware';
import {BadRequestError, EntityNotFoundError} from '../../utils/errors/errors';
import {ConnectorsList, tasker} from '../../connectors';
import {ProviderAccountDocument} from '../../connectors/base/account.document';
import {InitialTask} from '../../background/tasker/tasker';
import {toShortISO} from '../../../../shared/utils/date/date';

const app = express();

app.use(cors({origin: true, credentials: true})); // Automatically allow cross-origin requests
app.use(anyAuthMiddleware); // Add authorization
app.use(organizationMiddleware); // Add organization
app.use(accountMiddleware); // Add account

app.get('/backfill', async (req: express.Request, res: express.Response) => {
  console.info({url: req.url, authorization: req.headers.authorization});

  const connector = req.query.connector as string;
  const usageKey = req.query.usageKey as string;
  const start = req.query.start as string;
  const end = req.query.end as string;

  if (!connector || !usageKey || !start || !end) {
    throw new BadRequestError('Must send `connector`, `usageKey`, `start`, `end` parameters');
  }

  const connectorObj = ConnectorsList.find(c => c.type === connector);
  if (!connectorObj) {
    throw new EntityNotFoundError('connector');
  }

  const dateRange = {start, end};

  const account: ProviderAccountDocument = req.accountSnapshot.data() as ProviderAccountDocument;
  if (usageKey !== 'allUsage') {
    account.usage = {[connector]: {[usageKey]: toShortISO(new Date())}};
  }

  const configTask: InitialTask = connectorObj.getConfigTask(account, true);
  const accountTasks: InitialTask[] = await connectorObj.getAccountTasks(account, dateRange);
  let tasks = [...accountTasks, configTask];

  // Filter out tasks we don't want to run on backfill
  tasks = tasks.filter(t => !connectorObj.manualBackfillIgnoreTypes.has(String(t.subType)));
  for (const task of tasks) {
    task.priority = true;
  }

  // console.log('Backfill tasks:', connector, usageKey, start, end, tasks);
  await tasker.create(tasks);

  res.status(201).json({
    message: `Successfully created ${tasks.length} backfill tasks`,
  });
});

app.use(errorMiddleware); // Handle errors

// Expose Express API as a single Cloud Function:
export const accountsHttp = functions.https.onRequest(app);
