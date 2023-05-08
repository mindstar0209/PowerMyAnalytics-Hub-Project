const PROJECT_ID = 'power-my-analytics';

let functionsURL = `https://us-central1-${PROJECT_ID}.cloudfunctions.net/`;

if (process.env.FUNCTIONS_EMULATOR === 'true' || typeof jest !== 'undefined') {
  functionsURL = `http://127.0.0.1:5000/${PROJECT_ID}/us-central1/`;
}

export {functionsURL};
