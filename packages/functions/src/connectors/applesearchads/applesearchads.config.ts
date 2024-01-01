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
    'MHcCAQEEIN80rZdB78XlauW2IMI0S4uo/gCgeAIgEBobr9294MuhoAoGCCqGSM49\n' +
    'AwEHoUQDQgAE39v235VwJ7k60ztvrJvVF21zDOReeowUWrWaf1wCpltnPIcCSXL0\n' +
    'Tc4X+UBRkM6aUdCd84CIz7OAaS6I7CwDCw==\n' +
    '-----END EC PRIVATE KEY-----\n',
  publicKey:
    '-----BEGIN PUBLIC KEY-----\n' +
    'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE39v235VwJ7k60ztvrJvVF21zDORe\n' +
    'eowUWrWaf1wCpltnPIcCSXL0Tc4X+UBRkM6aUdCd84CIz7OAaS6I7CwDCw==\n' +
    '-----END PUBLIC KEY-----\n',
};
