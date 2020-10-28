import * as cors from 'cors';
import * as express from 'express';
import * as functions from 'firebase-functions';
import {errorMiddleware} from '../middlewares/error.middleware';
import {optionalMiddleware} from '../middlewares/optional.middleware';
import {anyAuthMiddleware} from '../middlewares/auth.middleware';
import {BadRequestError} from '../../utils/errors/errors';
import {tasker} from '../../connectors';
import {InitialTask} from '../../background/tasker/tasker';

const app = express();
app.use(cors({origin: true, credentials: true})); // Automatically allow cross-origin requests
app.use(optionalMiddleware(anyAuthMiddleware));  // Add authorization if exists

app.get('/backfill', async (req: express.Request, res: express.Response) => {
  console.info({url: req.url, authorization: req.headers.authorization});

  const importId = req.query.importId as string;
  const start = req.query.start as string;;
  const end = req.query.end as string;;

  if (!importId || !start || !end) {
    throw new BadRequestError('Must send `importId`, `start`, `end` parameters');
  }

  const dateRange = {
    start: new Date(start),
    end: new Date(end)
  };

  let task: InitialTask = {
    type: 'google_analytics',
    subType: 'imports',
    collection: 'gaImports',
    refId: importId,
    dates: {
      start: dateRange.start,
      end: dateRange.end,
      exclusive: false
    },
    priority: false,
    query: '',
    tracker: ''
  };

  console.log('GA import task:', task);
  await tasker.create([task]);

  res.status(201).json({
    message: `Successfully created backfill task`
  })
});

app.use(errorMiddleware); // Handle errors

// Expose Express API as a single Cloud Function:
export const gaImportsHttp = functions.https.onRequest(app);
