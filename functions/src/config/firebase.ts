export interface FirebaseConfiguration {
  cloudFunctions: string;
}

export const firebaseConfiguration: FirebaseConfiguration = {
  // cloudFunctions: 'https://us-central1-pma-auth-dev.cloudfunctions.net/'
  cloudFunctions: 'http://127.0.0.1:5000/pma-auth-dev/us-central1/'
};
