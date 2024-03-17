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

export const DatabaseServiceConfig: DatabaseServiceConfigModel = {
  host: '35.225.158.27',
  database: 'pma', // process.env.GCLOUD_PROJECT === 'pma-auth-dev' ? 'pma-dev' : 'pma',
  user: 'firebase',
  password: 'zp329j6lyztcdcqq',
};
