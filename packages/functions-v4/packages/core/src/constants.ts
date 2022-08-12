const PROJECT_ID = 'power-my-analytics';

let functionsURL = `https://us-central1-${PROJECT_ID}.cloudfunctions.net/`;

if (process.env.FUNCTIONS_EMULATOR === 'true' || typeof jest !== 'undefined') {
  functionsURL = `http://localhost:5000/${PROJECT_ID}/us-central1/`;
}

export {functionsURL};
