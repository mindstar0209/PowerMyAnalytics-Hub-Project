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
import {functionsURL} from '../../firebase';

const app = express();

app.use(cors({origin: true, credentials: true})); // Automatically allow cross-origin requests
app.use(anyAuthMiddleware); // Add authorization
app.use(organizationMiddleware); // Add organization
app.use(accountMiddleware); // Add account

app.post('/backfill', async (req: express.Request, res: express.Response) => {
  console.info({url: req.url, authorization: req.headers.authorization});

  const connector = req.body.connector as string;
  const connectorObj = ConnectorsList.find(c => c.type === connector);
  if (!connectorObj) {
    throw new EntityNotFoundError('connector');
  }

  if (connectorObj.isV4Migrated) {
    // TODO redirect to v4 backfill endpoint
    console.warn('SHOULD NEVER SEND REQUESTS HERE. PLEASE INVESTIGATE');

    const baseUrl = `${functionsURL}connectors-${connector.replace(/_/g, '-')}-scheduler/`;
    const redirectUrl = `${baseUrl}/backfill?${new URLSearchParams(req.query as any)}`;
    console.log('redirecting to', redirectUrl);

    res.redirect(307, redirectUrl); // must be 307 to preserve the body
  }

  const usageKey = req.body.usageKey as string;
  const reportTypes = req.body.reportTypes as string[];
  const start = req.body.start as string;
  const end = req.body.end as string;

  if (!connector || !usageKey || !start || !end) {
    throw new BadRequestError('Must send `connector`, `usageKey`, `start`, `end` parameters');
  }

  const dateRange = {start, end};

  const account: ProviderAccountDocument = req.accountSnapshot.data() as ProviderAccountDocument;
  if (usageKey !== 'allUsage') {
    account.usage = {[connector]: {[usageKey]: toShortISO(new Date())}};
  }

  const queries = connectorObj.queries(account);

  const configTask: InitialTask = connectorObj.getConfigTask(account, true);
  const accountTasks: InitialTask[] = connectorObj.getAccountTasks(account, dateRange, queries);
  let tasks = [...accountTasks, configTask];

  // Filter out tasks we don't want to run on backfill
  tasks = tasks.filter(t => !connectorObj.manualBackfillIgnoreTypes.has(String(t.subType)));

  // Only run tasks for requested report types
  if (reportTypes && reportTypes.length > 0) {
    tasks = tasks.filter(t => reportTypes.includes(String(t.subType)));
  }

  for (const task of tasks) {
    task.priority = true;
  }

  console.log('Backfill tasks:', connector, usageKey, start, end, reportTypes, tasks);
  await tasker.create(tasks);

  res.status(201).json({
    message: `Successfully created ${tasks.length} backfill tasks`,
  });
});

app.use(errorMiddleware); // Handle errors

// Expose Express API as a single Cloud Function:
export const accountsHttp = functions.https.onRequest(app);
