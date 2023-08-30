import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export interface AppleSearchAdsAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
  privateKey: string;
  publicKey: string;
}

export const applesearchadsAuthenticationConfig: AppleSearchAdsAuthenticationConfig = {
  tokenHost: 'https://appleid.apple.com/',
  tokenPath: 'auth/oauth2/token',
  apiUrl: 'https://api.searchads.apple.com/api/v4/',
  privateKey:
    '-----BEGIN EC PRIVATE KEY-----\n' +
    'MHcCAQEEIDGWy/BLqo4Bjh8Jp7FD9hkTKpU/G+3+jgPqC87f2egooAoGCCqGSM49\n' +
    'AwEHoUQDQgAEUxEFjU9ME1KHk7Wvp+oJ0tvnu0fmju44OeFnqouMkaPHR/kUkh7n\n' +
    'C9Y5MAKU9Z4MGdWp57qAMSiNIdJPGE5/xg==\n' +
    '-----END EC PRIVATE KEY-----',
  publicKey:
    '-----BEGIN PUBLIC KEY-----\n' +
    'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEUxEFjU9ME1KHk7Wvp+oJ0tvnu0fm\n' +
    'ju44OeFnqouMkaPHR/kUkh7nC9Y5MAKU9Z4MGdWp57qAMSiNIdJPGE5/xg==\n' +
    '-----END PUBLIC KEY-----',
};
