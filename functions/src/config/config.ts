// TODO separate into files


export const OAUTH_REDIRECT_URI = `https://auth.powermyanalytics.com/auth/`;

export const functionsConfig = {
  'encryptionKey': '-----BEGIN RSA PRIVATE KEY-----\n' +
    'MIIBOQIBAAJAUWqCwdiKyoic6odUbJBvmFZcsKqvyW98J6wkebE9F2hBYgkHvCQI\n' +
    'DgoFK+gG0rRi9qpbAKiNOk8BgKdaLGifdQIDAQABAkBCixiWUWOXCDOgqL2DAkaD\n' +
    'r0qRBuEoddt3HYauhAOXpiwoSGaOm1vHymiY4X/zwghSwE8jL1964P3Z23XImowh\n' +
    'AiEAoRX0hYXXqMbBEE17HH8mHRnpZ0S7PViRl91ZQHpEQ30CIQCBYz4PZAzm6tgR\n' +
    'qst7o1EKd4ptH9qLqgL+sY4nSagdWQIhAJyjC72Wk0lD01I19WOVZAtiOeq4E9Yo\n' +
    'PJLOo04mViDFAiBRMZvyQJCwH9MzUwCaN6RVcyqUzBZy6l8ywO05zkkHEQIgFtLQ\n' +
    '+hjitIsBhYeTKZ9X4WGmzqtKIgd+Fuh7OoXnvA0=\n' +
    '-----END RSA PRIVATE KEY-----',
  'database': {
    'host': '35.225.121.215',
    'database': 'pma',
    'user': 'firebase',
    'password': 'zp329j6lyztcdcqq'
  },
  'functions': {
    'base': 'https://us-central1-pma-auth.cloudfunctions.net/'
  },

  analytics: {
    importIdField: 'ga:referralPath'
  },
  'auth': {
    'bing': {
      'client_id': 'c081c11e-c2c9-450e-bad4-fea150a64623',
      'client_secret': 'fjHORAX008@[gyvqbFZ22*#',
      'token_host': 'https://login.live.com/',
      'token_path': 'oauth20_token.srf',
      'authorize_path': 'oauth20_authorize.srf',
      'auth_scope': 'bingads.manage',
      'dev_token': 'HWB8TMP331',
      'api': {
        'customer': 'https://clientcenter.api.bingads.microsoft.com/Api/CustomerManagement/v12/CustomerManagementService.svc?singleWsdl',
        'report': 'https://api.bingads.microsoft.com/Api/Advertiser/Reporting/v12/ReportingService.svc?singleWsdl'
      }
    },
    'mailchimp': {
      'client_id': '979699425725',
      'client_secret': '570886b5d5929187e895bff091156ca1ea3959e100a35a75a7',
      'token_host': 'https://login.mailchimp.com/oauth2/',
      'token_path': 'token',
      'authorize_path': 'authorize',
      'metadata_path': 'metadata'
    },
    'facebook': {
      'client_id': '1459933777609153',
      'client_secret': 'a6be4a19730bdf78285f0bebc0a8298a',
      'token_host': 'https://',
      'token_path': 'graph.facebook.com/v3.1/oauth/access_token',
      'authorize_path': 'www.facebook.com/v3.1/dialog/oauth',
      'auth_scope': [
        'email',
        'ads_management',
        'ads_read',
        'business_management',
        'instagram_basic',
        'instagram_manage_insights',
        'leads_retrieval',
        'read_insights',
        'manage_pages',
        'pages_show_list'
      ]
    },
    'linkedin': {
      'client_id': '78v2htnlvni36f',
      'client_secret': '8BiaUtfb6CEOCRlh',
      'token_host': 'https://www.linkedin.com/oauth/v2/',
      'token_path': 'accessToken',
      'authorize_path': 'authorization',
      'auth_scope': [
        'r_basicprofile',
        'r_emailaddress',
        'rw_organization_admin',
        'r_organization_social',
        'r_ads',
        'r_ads_reporting'
      ]
    },
    'amazon': {
      'client_id': 'amzn1.application-oa2-client.9b0466e9c442412c8139b154f2e5d7ea',
      'client_secret': 'aeaca67afb2d62f1435767e9c9afbef4bc8cd05c646c9547c9fa91f1fa662f4b',
      'token_host': 'https://',
      'token_path': 'api.amazon.com/auth/o2/token',
      'authorize_path': 'www.amazon.com/ap/oa',
      'auth_scope': 'profile cpc_advertising:campaign_management'
    },
    'adroll': {
      'client_id': 'HdXmiY8Ata0JVF2YGAjuL731KqpHv6E0',
      'client_secret': '542dE2isGUwRCd5b',
      'token_host': 'https://services.adroll.com/auth/',
      'token_path': 'token',
      'authorize_path': 'authorize',
      'auth_scope': 'all'
    },
    'pinterest': {
      'client_id': '4899006592055258377',
      'client_secret': 'bbfcd3dcb63a9a4056dfced436ff7a8a385317894a807dc2f2667e908b4e3442',
      'token_host': 'https://api.pinterest.com/',
      'token_path': 'v1/oauth/token',
      'authorize_path': 'oauth/',
      'auth_scope': ['read_public', 'read_relationships']
    },
    'google': {
      'client_id': '606653648723-k566fvtsbo079dgdtctekhuih0eiccnn.apps.googleusercontent.com',
      'client_secret': 'BYleRlyFiiEMC2NDzFfLZma5',
      'token_host': 'https://',
      'token_path': 'www.googleapis.com/oauth2/v4/token',
      'authorize_path': 'accounts.google.com/o/oauth2/v2/auth',
      'auth_scope': 'profile openid email https://www.googleapis.com/auth/business.manage https://www.googleapis.com/auth/analytics https://www.googleapis.com/auth/analytics.edit'
    },
    'ebay': {
      'client_id': 'PMAIndus-Analytic-PRD-f246ab013-d26ccdf5',
      'client_secret': 'PRD-246ab01390f0-b29a-46da-9589-28a6',
      'token_host': 'https://',
      'token_path': 'api.ebay.com/identity/v1/oauth2/token',
      'authorize_path': 'auth.ebay.com/oauth2/authorize',
      'auth_scope': 'https://api.ebay.com/oauth/api_scope https://api.ebay.com/oauth/api_scope/sell.marketing.readonly https://api.ebay.com/oauth/api_scope/sell.marketing https://api.ebay.com/oauth/api_scope/sell.inventory.readonly https://api.ebay.com/oauth/api_scope/sell.inventory https://api.ebay.com/oauth/api_scope/sell.account.readonly https://api.ebay.com/oauth/api_scope/sell.account https://api.ebay.com/oauth/api_scope/sell.fulfillment.readonly https://api.ebay.com/oauth/api_scope/sell.fulfillment https://api.ebay.com/oauth/api_scope/sell.analytics.readonly',
      'redirect_uri': 'PMA_Industries_-PMAIndus-Analyt-oeearg'
    },
    'quickbooks': {
      'client_id': 'Q0yDXMuDFn0cxd0fwQhgHSGnBlFMci3TodVGvlThtsKpEB3MsC',
      'client_secret': 'fpDYwE3hGjHPBUvsFbr17uBYlExGsmYe7hhj5HuI',
      'token_host': 'https://',
      'token_path': 'oauth.platform.intuit.com/oauth2/v1/tokens/bearer',
      'authorize_path': 'appcenter.intuit.com/connect/oauth2',
      'auth_scope': 'com.intuit.quickbooks.accounting openid profile email phone address'
    },
    'twitter': {
      'client_id': 'mLK2tcIAlRN6KyFloqMdPxuhm',
      'client_secret': '6zyjqqhEiOvWpPRjI1xioSpFMkLZexBC7tl7uHOIqdU4oVcdsD',
      'token_host': 'https://api.twitter.com/oauth/',
      'token_path': 'access_token',
      'authorize_path': 'authorize',
      'req_path': 'request_token'
    },
    'yahoo': {
      'client_id': 'dj0yJmk9dVczWk1pQ2lxYU5OJmQ9WVdrOWJqRlFNSHB6TjJzbWNHbzlNQS0tJnM9Y29uc3VtZXJzZWNyZXQmc3Y9MCZ4PWMw',
      'client_secret': '89a58688764d9e34fbf70a6ec2cf01d5b12cbe60',
      'token_host': 'https://api.login.yahoo.com/oauth2/',
      'token_path': 'get_token',
      'authorize_path': 'request_auth',
      'auth_scope': 'admg-w sdps-r'
    },
    'criteo': {
      'client_id': '',
      'client_secret': '',
      'token_host': 'https://api.criteo.com/marketing/',
      'token_path': 'oauth2/token',
      'authorize_path': '-',
      'auth_scope': null
    },
    'cartstack': {
      'client_id': '',
      'client_secret': '',
      'token_host': 'https://host',
      'token_path': '-',
      'authorize_path': '-',
      'auth_scope': null
    },
    'twitterads': {
      'client_id': 'hxkXaey8QTgK09bOdEZb0cZQ3',
      'client_secret': '0mw1xGkX5Zv6ftxAzUMrdlZ1qrOBhaajEKlbCyoHAatxvOc2vK',
      'token_host': 'https://api.twitter.com/oauth/',
      'token_path': 'access_token',
      'authorize_path': 'authorize',
      'req_path': 'request_token'
    },
    'amazonmws': {
      // region to PMA access key and secret
      'na': {
        id: 'AKIAJN5QEWFQKMCFSS6A',
        secret: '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'
      },
      'eu': {
        id: 'AKIAIP5EJMXICKTTPGFA',
        secret: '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'
      },
      'fe': {
        id: 'AKIAJ4RV6PKEAZJAXMCQ',
        secret: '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'
      },
      'client_id': '',
      'client_secret': '',
      'token_host': 'https://host',
      'token_path': '-',
      'authorize_path': '-',
      'auth_scope': null
    },
    'walmart': {
      'client_id': '',
      'client_secret': '',
      'token_host': 'https://marketplace.walmartapis.com',
      'token_path': '/v3/token',
      'authorize_path': '-',
      'auth_scope': null
    },
    'paypal': {
      'client_id': 'APP-1D575568C2537733J',
      'client_secret': '',
      'token_host': 'https://host',
      'token_path': '-',
      'authorize_path': '-',
      'req_path': 'request_token',
      'auth_scope':  ['ACCESS_BASIC_PERSONAL_DATA', 'ACCESS_ADVANCED_PERSONAL_DATA', 'TRANSACTION_SEARCH', 'TRANSACTION_DETAILS', 'ACCOUNT_BALANCE', 'REFUND', 'INVOICING', 'SETTLEMENT_REPORTING']
    },
    'shareasale': {
      'client_id': '',
      'client_secret': '',
      'token_host': 'https://host',
      'token_path': '-',
      'authorize_path': '-',
      'auth_scope': null
    },
    'perfectaudience': {
      'client_id': '',
      'client_secret': '',
      'token_host': 'https://api.perfectaudience.com',
      'token_path': '/auth',
      'authorize_path': '-',
      'auth_scope': null,
    },
    'listrak': {
      'client_id': '',
      'client_secret': '',
      'token_host': 'https://auth.listrak.com',
      'token_path': '/OAuth2/Token',
      'authorize_path': '-',
      'auth_scope': null
    },
    'snapchat': {
      'client_id': 'fe8e9d32-807f-456b-ba1f-f931724dc888',
      'client_secret': 'a93f7ae3a6fe0c39df9f',
      'token_host': 'https://accounts.snapchat.com/login/oauth2/',
      'token_path': 'access_token',
      'authorize_path': 'authorize',
      'auth_scope': 'snapchat-marketing-api'
    },
    'salesforce': {
      'client_id': '3MVG9GYWKbMgBvbz__2NPZMtK3j8RKZJRswfawXKI48N0RKp1IO0vItvSMNfC1cREnIdkq6ouhWCEzL8HYlv.',
      'client_secret': 'B9D052F48B570E090B0EC274697148A929E81920089593C44600302891DBAD00',
      'token_host': 'https://login.salesforce.com/services/oauth2/',
      'token_path': 'token',
      'authorize_path': 'authorize',
    },
    'hubspot': {
      'client_id': '4c987c8c-0451-4869-b5f9-6884c087e2ae',
      'client_secret': '6473ee61-1280-4ad4-bf14-389547022d23',
      'token_host': 'https://',
      'token_path': 'api.hubapi.com/oauth/v1/token',
      'authorize_path': 'app.hubspot.com/oauth/authorize',
      'auth_scope': 'contacts content business-intelligence',
    },
    'stripe': {
      'client_id': 'ca_G3BCAGVqehb3yFMkcz6qNIGLuW6WGVJC',
      'client_secret': 'sk_live_hwdjf2nHFG0mDO6rEIWphcdW003X3oAYpC',
      'token_host': 'https://connect.stripe.com/oauth/',
      'token_path': 'token',
      'authorize_path': 'authorize',
      'auth_scope': 'read_only',
    },
    'zoho': {
      'client_id': '1000.75QLE0N3P99VI479YF7TLKMIJYI6ZH',
      'client_secret': '06395df98f8c23c0e5cf33067b1d1f590f9c3fec31',
      'token_host': 'https://accounts.zoho.com/oauth/v2/',
      'token_path': 'token',
      'authorize_path': 'auth',
      'auth_scope': 'ZohoCRM.modules.ALL,ZohoCRM.org.ALL,ZohoCRM.users.ALL,ZohoCRM.bulk.read,ZohoCampaigns.campaign.READ,ZohoCampaigns.contact.READ',
    },
    'outbrain': {
      'client_id': '',
      'client_secret': '',
      'token_host': 'https://api.outbrain.com/amplify/v0.1/',
      'token_path': 'login',
      'authorize_path': '-',
      'auth_scope': null,
    },
    'shopify': {
      'client_id': '',
      'client_secret': '',
      'token_host': 'https://host',
      'token_path': '-',
      'authorize_path': '-',
      'auth_scope': null
    }
  }
};
