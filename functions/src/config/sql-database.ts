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
  connectionLimit: 1,
  connectTimeout: 60000,
  charset: 'utf8mb4_unicode_ci'
};
