import * as cors from 'cors';
import * as express from 'express';
import * as functions from 'firebase-functions';
import {errorMiddleware} from '../middlewares/error.middleware';
import {optionalMiddleware} from '../middlewares/optional.middleware';
import {anyAuthMiddleware} from '../middlewares/auth.middleware';
import {BadRequestError} from '../../utils/errors/errors';
//import {tasker} from '../../connectors';
//import {InitialTask} from '../../background/tasker/tasker';
import {toShortISO} from '../../../../shared/utils/date/date';

const app = express();
app.use(cors({origin: true, credentials: true})); // Automatically allow cross-origin requests
app.use(optionalMiddleware(anyAuthMiddleware));  // Add authorization if exists

app.get('/backfill', async (req: express.Request, res: express.Response) => {
  console.info({url: req.url, authorization: req.headers.authorization});

  const importId = req.query.importId;
  const start = req.query.start;
  const end = req.query.end;

  if (!importId || !start || !end) {
    throw new BadRequestError('Must send `importId`, `start`, `end` parameters');
  }

  const dateRange = {
    start: new Date(start),
    end: new Date(end)
  };

  let task = {
    type: 'google_analytics',
    subType: 'imports',
    collection: 'gaImports',
    refId: importId,
    dates: {
      start: toShortISO(dateRange.start),
      end: toShortISO(dateRange.end),
      exclusive: false
    },
    priority: false,
    waitTime: 1000,
    taskId: '0cey-google_analytics-imports-99914b932bd37a50b983c5e7c90ae93b-e27ec9428b76a53776ed67de3630943a',
    query: undefined,
    startedRunning: false,
    time: 0,
    tracker: '',
  };

  console.log('GA import task:', task);
  //await tasker.create([task]);

  res.status(201).json({
    message: `Successfully created backfill task`
  })
});

app.use(errorMiddleware); // Handle errors

// Expose Express API as a single Cloud Function:
export const gaImportsHttp = functions.https.onRequest(app);
