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
}
const ssl = process.env.SERVER_CERT
  ? {
      ca: process.env.SERVER_CERT?.replace(/\\n/g, '\n') ?? '', // The server certificate
      key: process.env.CLIENT_KEY?.replace(/\\n/g, '\n') ?? '', // The private key
      cert: process.env.CLIENT_CERT?.replace(/\\n/g, '\n') ?? '',
    }
  : undefined;
export const DatabaseServiceConfig: DatabaseServiceConfigModel = {
  host: '35.225.158.27',
  database: 'pma', // process.env.GCLOUD_PROJECT === 'pma-auth-dev' ? 'pma-dev' : 'pma',
  user: 'firebase',
  password: 'zp329j6lyztcdcqq',
  ssl,
};
