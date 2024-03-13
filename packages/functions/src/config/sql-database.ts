require('dotenv').config();
export interface DatabaseServiceConfigModel {
  host: string;
  database: string;
  user: string;
  password: string;
  connectionLimit?: number;
  connectTimeout?: number;
  ssl?: {
    ca: string;
    key: string;
    cert: string;
  };
  port?: number;
}

// const getKey = (key: string) => {
//   const value = process.env[key];
//   return value?.replace(/\\n/g, '\n') ?? '';
// };
// const ssl = process.env.SERVER_CERT
//   ? {
//       ca: getKey('SERVER_CERT'), // The server certificate
//       key: getKey('CLIENT_KEY'), // The private key
//       cert: getKey('CLIENT_CERT'), // The public key certificate
//     }
//   : undefined;
export const DatabaseServiceConfig: DatabaseServiceConfigModel = {
  host: '35.225.158.27',
  database: 'pma', // process.env.GCLOUD_PROJECT === 'pma-auth-dev' ? 'pma-dev' : 'pma',
  user: 'firebase',
  password: 'zp329j6lyztcdcqq',
  // ssl,
};
