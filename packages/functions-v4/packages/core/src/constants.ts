const PROJECT_ID = 'power-my-analytics';

const isLocal = () =>
  process.env.FUNCTIONS_EMULATOR === 'true' ||
  process.env.npm_lifecycle_event === 'playground' ||
  typeof jest !== 'undefined';

let functionsURL = `https://us-central1-${PROJECT_ID}.cloudfunctions.net/`;
if (isLocal()) {
  functionsURL = `http://localhost:5000/${PROJECT_ID}/us-central1/`;
}
export {functionsURL};

let functionsURLV3 = `https://us-central1-${PROJECT_ID}.cloudfunctions.net/`;
if (isLocal()) {
  functionsURLV3 = `http://127.0.0.1:5100/${PROJECT_ID}/us-central1/`;
}
export {functionsURLV3};
