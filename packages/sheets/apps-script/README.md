# PMA Google Sheets

On first install, go to `apps-script` and run:

```
npm i -D @types/google-apps-script @types/google-apps-script-oauth2
```

It should install both @types/google-apps-script @types/google-apps-script-oauth2 and clasp

When you want to push the code go to `apps-script` and run:
If it's the first time you run it, you should login to clasp

```
clasp login
```

```
npm run deploy
```

Inorder to deploy it we should create new version and change the version in the GCP

```
https://console.cloud.google.com/apis/api/appsmarket-component.googleapis.com/googleapps_sdk?project=offline-transactions
```

Go to App Configuration and change the version of the `Sheets Add-on script version` to the latest version
