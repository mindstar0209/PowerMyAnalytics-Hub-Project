import * as express from 'express';
import SimpleProfileMapper from './simpleProfileMapper';

export const cert = `-----BEGIN CERTIFICATE-----
MIIDVjCCAj4CCQCo9txeMSHHoDANBgkqhkiG9w0BAQsFADBtMQswCQYDVQQGEwJV
UzETMBEGA1UECAwKQ2FsaWZvcm5pYTEWMBQGA1UEBwwNU2FuIEZyYW5jaXNjbzEQ
MA4GA1UECgwHSmFua3lDbzEfMB0GA1UEAwwWVGVzdCBJZGVudGl0eSBQcm92aWRl
cjAeFw0yMzAxMDkxNjQ5MTJaFw00MzAxMDQxNjQ5MTJaMG0xCzAJBgNVBAYTAlVT
MRMwEQYDVQQIDApDYWxpZm9ybmlhMRYwFAYDVQQHDA1TYW4gRnJhbmNpc2NvMRAw
DgYDVQQKDAdKYW5reUNvMR8wHQYDVQQDDBZUZXN0IElkZW50aXR5IFByb3ZpZGVy
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAumPM7+DVfYs76/R6GR+P
oadA1QafBQqu+N5YOmZU9xZ47i8ZYUAIXdhR0p/eQQyhqnUPJZGAbEgaGjipwNMO
QKeMP0fmlsJm+KdWKjSBzrAVJuEjM/pcKYRVHALCqK0pD9i+sEgLzPIzW/anLxqO
LvxIkXWSIjSB0/UbxqHKY+vsoryRgFl5zroQcmlU0hmBn4gfXCE2L8YKMNxCIHlv
gWZaJv4XkrtGfhPau9cGpdIxK7JLuVRE2MjzxfIhnEoOx0De0AQtWp8efZLgZV0Q
MIRkgMezOQfdVjbTcHM/kqhsaRFdKh11a0LcslHK+H+phau9QlDoYwP6a65P1BiM
WwIDAQABMA0GCSqGSIb3DQEBCwUAA4IBAQAgmFHSfPKTxwNwbzUstQZQ/pOpqF/D
ZnufJDz/jKnFkakxFQ4YQBirtdaSYVmmgW4BaPh0TvxjAqF21pNcc26GOAOP+ljE
1NiYKFrozWY5xlREiDJObl0gsjFipvW55HWua3rDgO1chsW+eT7BMs7EDYyz9JWd
V3hDFiRxH5/tyOPITHvDplyyhBnY3PysNUmala7gMbVOXfJj2twDZd+WHcuDrhet
KLYv32p+YswSmOS/u4XcIbumW6rsyeRr7HG/N7ALAESoHpyc1Z2DJzTpNj7aSrC3
Lg1+qQkG6wrgzVyeuBwDXpjbmSoP1UIqPfjJthROblxnqvOxyPjxgKIq
-----END CERTIFICATE-----
`;
export const key = `-----BEGIN PRIVATE KEY-----
MIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC6Y8zv4NV9izvr
9HoZH4+hp0DVBp8FCq743lg6ZlT3FnjuLxlhQAhd2FHSn95BDKGqdQ8lkYBsSBoa
OKnA0w5Ap4w/R+aWwmb4p1YqNIHOsBUm4SMz+lwphFUcAsKorSkP2L6wSAvM8jNb
9qcvGo4u/EiRdZIiNIHT9RvGocpj6+yivJGAWXnOuhByaVTSGYGfiB9cITYvxgow
3EIgeW+BZlom/heSu0Z+E9q71wal0jErsku5VETYyPPF8iGcSg7HQN7QBC1anx59
kuBlXRAwhGSAx7M5B91WNtNwcz+SqGxpEV0qHXVrQtyyUcr4f6mFq71CUOhjA/pr
rk/UGIxbAgMBAAECggEAPo64fdpMTTKqDeuj/0KkhnEIRXdPb/XB/C1EF3W5FqUo
OWj9b7J6HGU6MSMPCW4f5IIdb1KCc9VPTXWvI9Syd+jEHYkYT4k33kTrmoa8+o4G
y2HM2ukwfY64sgoLI2na2kK43ZmQvFyd+EO0oQ6cohBymr+HKIvO90DQ7b3nm9lD
YZdr8XoWWntspjqM3BTcOk5teYhHUAGzpHZNiLdtWorrwdUEeTMMQ2LKL7X1fRs+
cSACE+FdhlRH0G/LmFsBwfVeTFLD9jUcILSzVKWEVMaTmGp/a8jq6nunEhLI/isX
7PJH5K5q0xslAUZyUKqqg/01xT9Wnk24IxD0s/++4QKBgQD4Q97FnGvd/batW7lM
a3dURj9Q7krMmKgLPAwCBKFtkTgz9/DU+o48PZOL8ACViVaOXT7CxnH2m7DBxl37
V1vAvKwmxjrt8nepjWFW+kUVkgrWyrmuve1qSZ2zFRciY77h+nkw/L3mg+SAhTnf
ynRjy4djCiulYhAHGp8nGQp9PQKBgQDAMmvcc/0o3kKp+JOZVtTq1ToBOEe3AZL9
cP8nTpOMmXJ2qrCjNu4s3BhtfiMx/rn6Fzut9d60Yao1wsipdNnjv1wnJIrQyI4I
0aT9dinkD21mDxaJ7KT2YoG8/aAMClHj6H5TS2uTK0SRYeRXeX8bqHRnmSao8AzI
JupKhIj5dwKBgDHps0gXgrhG4gtIfaCXmo4e8Wvb/L3VkzNvBxsAw1O79oi8OHcZ
SK9j0d44imWGDxjgNlYCf7cM5iSPNSXrEk9Vn2bMQ9zC+rvj6MYL2wfTLMqyR1KS
bMEJu+LdQqFvXFkiemsW5TcLHU2Ze2E62tuVd8q5qLy/UmmbOJQrvKghAoGBAKRc
OitbsZp6gA30+tw+CnUMhb83TvTszrQYJsuJgdrR+rYKgGYDeqk4S1ePcC+4A3kg
1zOMOLiPcMzq10k7GX6PThJXSLMFX5mhFvR+UZKrssV9j6vBiMz/Lq3dQzootSEu
2KEItWU0sj2Vtn0r9IxFgc56hTohlvyvctro/m4/AoGBAJUNfqFOM6Ips2KhKC5R
vrQg3hn5JR4XrcmD4omB4F50W70YJYWCb7VmaqfIsBwTsqnSbfSja/eWe2gaMLN9
KtcuUjU2bZkq94Xi9Ds4P2wg/KC7+w/mOsldkzo6WfKk7AfkeppHrncPJHkZPNGs
ZI5oMdT9iNjMNnj/eVyRQq8N
-----END PRIVATE KEY-----
`;

// PROD
// export const SAMLResponseURL = 'https://accounts.zohoportal.com/accounts/csamlresponse/10013494074';
// export const SAMLRequestURL = 'https://accounts.zohoportal.com/accounts/csamlrequest/10013494074';
// export const relayState = 'aHR0cHM6Ly9zdXBwb3J0LnBvd2VybXlhbmFseXRpY3MuY29tL3BvcnRhbC8=';

// DEV
export const SAMLResponseURL = 'https://accounts.zohoportal.eu/accounts/csamlresponse/30006987189';
export const SAMLRequestURL = 'https://accounts.zohoportal.eu/accounts/csamlrequest/30006987189';
export const relayState = 'aHR0cHM6Ly9wb3dlcm15YW5hbHl0aWNzMy56b2hvZGVzay5ldS9wb3J0YWwv';

export const idpOptions = {
  issuer: 'urn:pma:idp',
  cert,
  key,
  signResponse: true,
  authnContextClassRef: 'urn:oasis:names:tc:SAML:2.0:ac:classes:PasswordProtectedTransport',
  includeAttributeNameFormat: true,
  getPostURL: function (
    wtrealm: string,
    wreply: string,
    req: express.Request,
    callback: (error: Error | null, postURL: string) => void
  ) {
    return callback(null, SAMLResponseURL);
  },
  audience: SAMLRequestURL,
  destination: SAMLResponseURL,
  recipient: SAMLResponseURL,
  getUserFromRequest: function (req: express.Request) {
    return req.authId;
  },
  transformAssertion: function (assertionDom: any) {},
  profileMapper: SimpleProfileMapper.fromMetadata(null),
  RelayState: relayState,

  responseHandler: function (
    response: {toString: (arg0: string) => any},
    opts: {postUrl: any; RelayState: any},
    req: express.Request,
    res: express.Response,
    next: any
  ) {
    const AcsUrl = opts.postUrl;
    const SAMLResponse = response.toString('base64');
    const RelayState = opts.RelayState;
    const reply = {
      AcsUrl,
      SAMLResponse,
      RelayState,
    };
    res.json(reply);
  },
};
