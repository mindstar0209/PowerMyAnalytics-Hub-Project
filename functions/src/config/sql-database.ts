export interface DatabaseServiceConfigModel {
  host: string;
  database: string;
  user: string;
  password: string;
  connectionLimit: number,
  connectTimeout: number,
  charset: string
}

export const DatabaseServiceConfig: DatabaseServiceConfigModel = {
  host: '35.225.121.215',
  database: 'pma', // process.env.GCLOUD_PROJECT === 'pma-auth-dev' ? 'pma-dev' : 'pma',
  user: 'firebase',
  password: 'zp329j6lyztcdcqq',
  connectionLimit: 10, // Per cloud function, this might be too many.
  connectTimeout: 60000,
  charset: 'utf8mb4_unicode_ci'
};
