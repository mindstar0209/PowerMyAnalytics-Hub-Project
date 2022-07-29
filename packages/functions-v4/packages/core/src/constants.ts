import {overrideConsoleWithLogger} from './firebase-utils/logger/logger';

const PROJECT_ID = 'power-my-analytics';

export let functionsURL = `http://localhost:5000/${PROJECT_ID}/us-central1/`;

if (process.env.NODE_ENV === 'production') {
  functionsURL = `https://us-central1-${PROJECT_ID}.cloudfunctions.net/`;
}
overrideConsoleWithLogger();
