import * as functions from 'firebase-functions';
import * as express from 'express';
import * as cors from 'cors';
import {errorMiddleware} from '../middlewares/error.middleware';
import {Request, Response} from 'express';

const app = express();

// Automatically allow cross-origin requests
app.use(cors({origin: true}));

// build multiple CRUD interfaces:
app.get('/', (req: Request, res: Response) => res.send('Hello World!'));
app.use(errorMiddleware); // Handle errors
export const assafHttp = functions.https.onRequest(app);
