# Apple Search Ads

## Authentication

For authentication, we must generate a new private/public key pair every 180 days. This can be done using the following command:

```bash
openssl ecparam -genkey -name prime256v1 -noout -out private-key.pem
openssl ec -in private-key.pem -pubout -out public-key.pem
```

Then change `privateKey` and `publicKey` in `applesearchads.auth.ts` to the contents of the respective files.
