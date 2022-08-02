const PROJECT_ID = 'power-my-analytics';

const functionsURL = `https://us-central1-${PROJECT_ID}.cloudfunctions.net/`;

// TODO understand why this is not working. how can we identify production?
// if (process.env.NODE_ENV !== 'production') {
//   functionsURL = `http://localhost:5000/${PROJECT_ID}/us-central1/`;
// }

export {functionsURL};
