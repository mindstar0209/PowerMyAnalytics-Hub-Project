import {Injectable} from '@angular/core';
import {PMAService} from './pma.service.interface';
import {DateRange, ReportOptions, ReportFilter} from './report.types';

// Implement mock PMA Service for development

async function request(endPoint: string) {
  const url = 'https://us-central1-power-my-analytics.cloudfunctions.net/' + endPoint;
  const res = await fetch(url, {headers: {authorization: 'Bearer 0d6c6d3a-fb82-40b8-b180-c27294ac8f96'}});
  return await res.json();
}

@Injectable({
  providedIn: 'root'
})
export class PMAServiceMock extends PMAService {
  constructor() {
    super();

    // The user has already authenticated
    
    this.isSignedIn = true;
  }

  async getConnectors() {
    //return request('http-connectors');
    return [
      {
          "type": "facebook_ads",
          "provider": "facebook",
          "title": "Facebook Ads",
          "color": {
              "base": "#3b5998",
              "contrast": "white"
          },
          "logoName": "facebook/facebook",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbxGg02Gvr4mgqIEGf1sa2eyflhgVSZ_yBvfTqJ0udF7C_oKsrrxBUc",
              "googleAnalytics": true,
              "googleSheets": true
          }
      },
      {
          "type": "facebook_pages",
          "provider": "facebook",
          "title": "Facebook Insights",
          "color": {
              "base": "#3b5998",
              "contrast": "white"
          },
          "logoName": "facebook/facebook",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbz9nO9WcFo2ARNg8aU0M6p6ABn-TT86c5ucSJy-a3r02SE6V2jA_y7E",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "facebook_instagram_ads",
          "provider": "facebook",
          "title": "Instagram Ads",
          "color": {
              "base": "#E1306C",
              "contrast": "white",
              "iconColors": [
                  "#515BD4",
                  "#8134AF",
                  "#DD2A7B",
                  "#FEDA77",
                  "#F58529"
              ]
          },
          "logoName": "instagram/instagram",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbzJaJmuL8bo6Zzzcd-dkejJbRE5Tfoz9bk7k4sYlz5ZIaQPeSaktSSn36fT4-io2oU",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "facebook_instagram",
          "provider": "facebook",
          "title": "Instagram Insights",
          "color": {
              "base": "#E1306C",
              "contrast": "white",
              "iconColors": [
                  "#515BD4",
                  "#8134AF",
                  "#DD2A7B",
                  "#FEDA77",
                  "#F58529"
              ]
          },
          "logoName": "instagram/instagram",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycby-ydSIUIGX0O5gbU7Y0qbdG43B7F7XgRju8YVYz9_uNPHOjcmiSQ7uDH_76l3rY4gy",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "bing",
          "provider": "bing",
          "title": "Microsoft Ads",
          "color": {
              "base": "#00ADEF",
              "contrast": "white",
              "iconColors": [
                  "#F25022",
                  "#7FBA00",
                  "#00A4EF",
                  "#FFB900"
              ]
          },
          "logoName": "bing/bing",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbxyQIOsJTY3AmVg2dsDjcg7l0X68d18s_c3_eiB6otK9lHY6136aVYgreFRigSM1ZE",
              "googleAnalytics": true,
              "googleSheets": true
          }
      },
      {
          "type": "amazonmws",
          "provider": "amazonmws",
          "title": "Amazon MWS",
          "color": {
              "base": "#ff9900",
              "contrast": "black"
          },
          "logoName": "amazon/amazon",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbxR5HcCy7_IVCg3_lK2CczPRIeg0OFLcUBorchFdfd8ut-sTHRPjYUX",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "linkedin_companies",
          "provider": "linkedin",
          "title": "LinkedIn Companies",
          "color": {
              "base": "#0077b5",
              "contrast": "white"
          },
          "logoName": "linkedin/linkedin",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbzGZATqdVe5SYkiG4xuzujdfTXiuRHVxnF-p8TouWGM5ZH9x-aVR32u9m0DKTykBUww",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "linkedin_ads",
          "provider": "linkedin",
          "title": "LinkedIn Ads",
          "color": {
              "base": "#0077b5",
              "contrast": "white"
          },
          "logoName": "linkedin/linkedin",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbxi_wYFELWtVU0TyHS8CC7QIuaH1dcUSWgvueG5gctkvd7QcjhKttI",
              "googleAnalytics": true,
              "googleSheets": true
          }
      },
      {
          "type": "google_mybusiness",
          "provider": "google",
          "title": "Google My Business",
          "color": {
              "base": "#4285F4",
              "contrast": "white",
              "iconColors": [
                  "#4285F4",
                  "#DB4437",
                  "#F4B400",
                  "#0F9D58"
              ]
          },
          "logoName": "google/google",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbzIHINVV9n225Eep9or9gUuZqtC978IL8e4ugckK56hcMyVR8YRjqqcpbkPgKyEW_UM",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "adroll",
          "provider": "adroll",
          "title": "AdRoll",
          "color": {
              "base": "#2C9FDD",
              "contrast": "white"
          },
          "logoName": "a_droll/a_droll",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbytWKWQzdmjgGipCu5iIiVAmsww5sNqdbKDT8km2HjduAzDL8RbhR8",
              "googleAnalytics": true,
              "googleSheets": true
          }
      },
      {
          "type": "mailchimp",
          "provider": "mailchimp",
          "title": "Mailchimp Analytics",
          "color": {
              "base": "#111111",
              "contrast": "white"
          },
          "logoName": "mailchimp/mailchimp",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbzNdjcte_TDZkyB0nD-GvdGHRQprtPLVQlS294a6XgTFGYNbL8ZySurNqojE5IPWHI",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "twitter_analytics",
          "provider": "twitter",
          "title": "Twitter Analytics",
          "color": {
              "base": "#00aced",
              "contrast": "white"
          },
          "logoName": "twitter/twitter",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbyuHGP0JwDlevtwlwY-jI_dHqEokgcyG3l_ejBC8_cSY78UrbB8i17c",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "hubspot",
          "provider": "hubspot",
          "title": "HubSpot",
          "color": {
              "base": "#ff6f69",
              "contrast": "black"
          },
          "logoName": "hubspot/hubspot",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbxChM73nXmLYWEIk5QcfLY-tKlmYtBo0xOGTHumDhx6c7wANjiwxoVF1cXn3wxV_V64",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "criteo",
          "provider": "criteo",
          "title": "Criteo",
          "color": {
              "base": "#FB9816",
              "contrast": "white"
          },
          "logoName": "criteo/criteo",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbyHF6mUr1B4KKy1s51xAhrZJ7Gr5SAUieQrU6J8Y5q85D8oU3PA4ls",
              "googleAnalytics": true,
              "googleSheets": true
          }
      },
      {
          "type": "pinterest",
          "provider": "pinterest",
          "title": "Pinterest",
          "color": {
              "base": "#C92228",
              "contrast": "white"
          },
          "logoName": "pinterest/pinterest",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbxiXKruNDXjm6zseIFlJ-hnqbpY-LjGufHCyl1ThFzqAslQTwfRJ8k",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "yahoo_gemini",
          "provider": "yahoo",
          "title": "Verizon Media Native Ads",
          "color": {
              "base": "#111111",
              "contrast": "white"
          },
          "logoName": "yahoo/yahoo",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbw_vzbI97mAIeV8IRFgndJu1nZzl3eka9fAKXM76IITX9sm5ma8VJs",
              "googleAnalytics": true,
              "googleSheets": true
          }
      },
      {
          "type": "ebay",
          "provider": "ebay",
          "title": "eBay",
          "color": {
              "base": "#b62020",
              "contrast": "white",
              "iconColors": [
                  "#E53238",
                  "#0064D2",
                  "#F5AF02",
                  "#86B817"
              ]
          },
          "logoName": "ebay/ebay",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbzKSXD-PGJJYLK0TntMgMKYPdqSeyluF9xVcMWsNMRaNsRi-iXTpWJR",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "snapchat",
          "provider": "snapchat",
          "title": "Snapchat",
          "color": {
              "base": "#fffc00",
              "contrast": "black",
              "text": "black"
          },
          "logoName": "snapchat/snapchat",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycby4GYbWLHFffVCJemsBODSnz2aCHycxK2Vgx66K7nCuXbSArUFanWAGzWui0ZAxHqLA",
              "googleAnalytics": true,
              "googleSheets": true
          }
      },
      {
          "type": "shopify",
          "provider": "shopify",
          "title": "Shopify",
          "color": {
              "base": "#92B558",
              "contrast": "white"
          },
          "logoName": "shopify/shopify",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbxV0--B1PTl6TuPsnqJ7RaZl9P09FlT7OQ7Isbq38Na3hjhkNEhypDG1wgTgoWPTKQ",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "paypal",
          "provider": "paypal",
          "title": "PayPal",
          "color": {
              "base": "#003087",
              "contrast": "white",
              "iconColors": [
                  "#00457C",
                  "#0079C1"
              ]
          },
          "logoName": "paypal/paypal",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbybDBmmNrMq255ykeU8GNuuoczvNA5RnnWvtbSMFdTPpYBb7yrusoEs",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "outbrain",
          "provider": "outbrain",
          "title": "Outbrain",
          "color": {
              "base": "#ff9900",
              "contrast": "white"
          },
          "logoName": "outbrain/outbrain",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbzdiZ9R5_0ePBia2qJpiZck65KzSyNOQ6w3N91mqEMvmFEa4zkH8B-e57naQXELVnKS",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "walmart",
          "provider": "walmart",
          "title": "Walmart",
          "color": {
              "base": "#DAA520",
              "contrast": "white"
          },
          "logoName": "walmart/walmart",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbysbK_RSLcWOtdHsMMJ-diAZg3noFgSOGqjHe0PeW59aNwjjRi19jUhB7joxkRH54wC",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "quickbooks",
          "provider": "quickbooks",
          "title": "QuickBooks",
          "color": {
              "base": "#108000",
              "contrast": "white"
          },
          "logoName": "quickbooks/quickbooks",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbxx4bQ0Qjiv4QfowI42fB6dd22CqIUFyohq6GpZyF5lhafOklA9EYgUuKQdipqq_Dg",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "perfectaudience",
          "provider": "perfectaudience",
          "title": "Perfect Audience",
          "color": {
              "base": "#696969",
              "contrast": "white"
          },
          "logoName": "perfectaudience/perfectaudience",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbyTbmUgMCEiMbj1LQ66tP6k8xcLjgefxLowATuQzMoSjWhv2f5gLmhEujyxbPU9AyPm",
              "googleAnalytics": true,
              "googleSheets": true
          }
      },
      {
          "type": "shareasale",
          "provider": "shareasale",
          "title": "ShareASale",
          "color": {
              "base": "#ffcc00",
              "contrast": "white"
          },
          "logoName": "shareasale/shareasale",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbyLETMhRLQdtDBzIJGFs0iWcIUrrGvsoO3qWuqh653c7Wt0qFfNG7YIMVMPX8SEnLnX",
              "googleAnalytics": true,
              "googleSheets": true
          }
      },
      {
          "type": "cartstack",
          "provider": "cartstack",
          "title": "CartStack",
          "color": {
              "base": "#52527a",
              "contrast": "white"
          },
          "logoName": "cartstack/cartstack",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbwR8jy5ilri4LENMrSIXPfc6rN7UNs4KXU4NfkAQISnY0XyAhFa3-CAFVz7GtOwOvg",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "taboola",
          "provider": "taboola",
          "title": "Taboola",
          "color": {
              "base": "#004d99",
              "contrast": "white"
          },
          "logoName": "taboola/taboola",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbz4NefnulCw90uuptalLGof2RYfsxKj1jArYGC6SAcYfuD-Slgz_3AjvY5XnW_YZCY",
              "googleAnalytics": true,
              "googleSheets": true
          }
      },
      {
          "type": "campaignmonitor",
          "provider": "campaignmonitor",
          "title": "Campaign Monitor",
          "color": {
              "base": "#7856ff",
              "contrast": "white"
          },
          "logoName": "campaignmonitor/campaignmonitor",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbw0Kwc6VRuxbGKhTOgWWRZ9cKgJ7_dw-w741ya-gfDCxknWBYyIq0hr7tN2bCJqxnI",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "quora",
          "provider": "quora",
          "title": "Quora Ads (Beta)",
          "color": {
              "base": "#b92b27",
              "contrast": "black"
          },
          "logoName": "quora/quora",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbyIMmFN8Wq6L8cYOsxBmiTQN8iOcqHfIHmPQRvXXWm69e3WCcf_p1DEjc-oAtv7udFr",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "stripe",
          "provider": "stripe",
          "title": "Stripe",
          "color": {
              "base": "#6772e5",
              "contrast": "white"
          },
          "logoName": "stripe/stripe",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbxX8s8cVwirRM58LPjPfZV8GFeuqwYyWb1PPkjs_1uIoJovOayiH21w48U-P-IPz4JU",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "constantcontact",
          "provider": "constantcontact",
          "title": "ConstantContact",
          "color": {
              "base": "#1856ed",
              "contrast": "white"
          },
          "logoName": "constantcontact/constantcontact",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbzwtBTyrAB3mfVq_9ksNOCwBPRiJkUsno57y0uNK5aEbFMlMzkQ6Tw",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "tiktok",
          "provider": "tiktok",
          "title": "TikTok",
          "color": {
              "base": "#111111",
              "contrast": "white"
          },
          "logoName": "tiktok/tiktok",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=AKfycbwPPMPObMT5pbSDZqV4vFOdbWt-Bl2Wa4AtE9zmgX7MOQoktSMMOFVDAeTDejSCNxU",
              "googleAnalytics": true,
              "googleSheets": true
          }
      },
      {
          "type": "google_ads",
          "provider": "google",
          "title": "Google Ads",
          "color": {
              "base": "#1a73e8",
              "contrast": "white"
          },
          "logoName": "google/third_party/google_ads",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=11",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "google_bigquery",
          "provider": "google",
          "title": "BigQuery",
          "color": {
              "base": "#1a73e8",
              "contrast": "white"
          },
          "logoName": "google/third_party/google_bigquery",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=2",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "google_campaign_manager",
          "provider": "google",
          "title": "Campaign Manager",
          "color": {
              "base": "#1a73e8",
              "contrast": "white"
          },
          "logoName": "google/third_party/google_campaign_manager",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=12",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "google_cloud_spanner",
          "provider": "google",
          "title": "Cloud Spanner",
          "color": {
              "base": "#1a73e8",
              "contrast": "white"
          },
          "logoName": "google/third_party/google_cloud_spanner",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=22",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "google_cloud_sql",
          "provider": "google",
          "title": "Cloud SQL for MySQL",
          "color": {
              "base": "#1a73e8",
              "contrast": "white"
          },
          "logoName": "google/third_party/google_cloud_sql",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=9",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "google_display_and_video_360",
          "provider": "google",
          "title": "Display & Video 360",
          "color": {
              "base": "#1a73e8",
              "contrast": "white"
          },
          "logoName": "google/third_party/google_display_and_video_360",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=25",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "google_extract_data",
          "provider": "google",
          "title": "Extract Data",
          "color": {
              "base": "#1a73e8",
              "contrast": "white"
          },
          "logoName": "google/third_party/google_extract_data",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=23",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "google_file_upload",
          "provider": "google",
          "title": "File Upload",
          "color": {
              "base": "#1a73e8",
              "contrast": "white"
          },
          "logoName": "google/third_party/google_file_upload",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=13",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "google_ad_manager",
          "provider": "google",
          "title": "Google Ad Manager",
          "color": {
              "base": "#1a73e8",
              "contrast": "white"
          },
          "logoName": "google/third_party/google_ad_manager",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=16",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "google_ga",
          "provider": "google",
          "title": "Google Analytics",
          "color": {
              "base": "#1a73e8",
              "contrast": "white"
          },
          "logoName": "google/third_party/google_ga",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=1",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "google_cloud_storage",
          "provider": "google",
          "title": "Google Cloud Storage",
          "color": {
              "base": "#1a73e8",
              "contrast": "white"
          },
          "logoName": "google/third_party/google_cloud_storage",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=19",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "google_sheets",
          "provider": "google",
          "title": "Google Sheets",
          "color": {
              "base": "#1a73e8",
              "contrast": "white"
          },
          "logoName": "google/third_party/google_sheets",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=4",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "google_storage",
          "provider": "google",
          "title": "MySQL",
          "color": {
              "base": "#1a73e8",
              "contrast": "white"
          },
          "logoName": "google/third_party/google_storage",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=8",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "google_storage_postgre",
          "provider": "google",
          "title": "PostgreSQL",
          "color": {
              "base": "#1a73e8",
              "contrast": "white"
          },
          "logoName": "google/third_party/google_storage_postgre",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=15",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "google_search_ads_360",
          "provider": "google",
          "title": "Search Ads 360",
          "color": {
              "base": "#1a73e8",
              "contrast": "white"
          },
          "logoName": "google/third_party/google_search_ads_360",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=26",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "google_searchconsole",
          "provider": "google",
          "title": "Search Console",
          "color": {
              "base": "#1a73e8",
              "contrast": "white"
          },
          "logoName": "google/third_party/google_searchconsole",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=14",
              "googleAnalytics": false,
              "googleSheets": true
          }
      },
      {
          "type": "google_youtube",
          "provider": "google",
          "title": "YouTube Analytics",
          "color": {
              "base": "#1a73e8",
              "contrast": "white"
          },
          "logoName": "google/third_party/google_youtube",
          "integrations": {
              "dataStudio": "https://datastudio.google.com/u/0/datasources/create?connectorId=7",
              "googleAnalytics": false,
              "googleSheets": true
          }
      }
    ];
  }

  async getOrganizations() {
    //return request('http-organizations');
    return [{"name":"Power My Analytics","id":"LythOlpWZHzQFv6XPeRV"},{"name":"Web Gumption","id":"E6yDtJubcBqxujCExhge"},{"name":"Upster","id":"Lg3oo5Fimrcd9AiX0kiO"},{"name":"Bullseye Strategy","id":"VQrCbRTVEbZhvTxTcrdc"},{"name":"Infinitum Analytics's Hub","id":"uEbkaBbB5MvTdL4nEEiL"},{"name":"John Pistone's Hub","id":"xujj4uWm44F1kbufME0d"},{"name":"Steve Test 2","id":"zDrZv0XYnyzevOAEqaJv"}];
  }

  async getOrganizationAccounts(organizationId: string, connector: string) {
    //return request(`http-organizations/${organizationId}/accounts/${connector}`);
    return [{"photoURL":"https://graph.facebook.com/10158191208339003/picture?type=small","email":"jeremysherman92@gmail.com","displayName":"Jeremy Sherman","id":"facebook-10158191208339003"},{"photoURL":"https://graph.facebook.com/10158268166768939/picture?type=small","email":"tiffanyloujones@gmail.com","displayName":"Tiffany Jones","id":"facebook-10158268166768939"},{"displayName":"George Avgeropoulos","photoURL":"https://graph.facebook.com/831481303602318/picture?type=small","email":"promotions@greekmarket.com","id":"facebook-831481303602318"},{"photoURL":"https://graph.facebook.com/1516721155103340/picture?type=small","displayName":"Morgan Jones","email":"ecomiq@gmail.com","id":"facebook-1516721155103340"},{"email":"samstobbelaar@gmail.com","displayName":"Sam Stobbelaar","photoURL":"https://graph.facebook.com/2907489195995241/picture?type=small","id":"facebook-2907489195995241"},{"email":"powermyanalytics@gmail.com","photoURL":"https://graph.facebook.com/1580411788887233/picture?type=small","displayName":"Morgan Jones","id":"facebook-1580411788887233"},{"email":"amitmoryossef@gmail.com","displayName":"Amit Moryossef","photoURL":"https://graph.facebook.com/1501325739971199/picture?type=small","id":"facebook-1501325739971199"},{"email":"superchris_123@hotmail.com","photoURL":"https://graph.facebook.com/10160660157800317/picture?type=small","displayName":"Christopher Hodgson","id":"facebook-10160660157800317"}];
  }

  /*async getConfig(connector: string, connectorApiType: string, organizationId: string, accountId: string) {
    // return request('connectors-' + connectorApiType.replace('_', '-') + '-config')
    return [{
      'type': 'SELECT_SINGLE',
      'name': 'account',
      'displayName': 'Account',
      'helpText': 'Select the account you want to report on',
      'options': [{'label': ' - Ivo Pontes', 'value': 'act_247841562561565'}, {
        'label': ' - Morgan Jones',
        'value': 'act_1409739989158707'
      }, {'label': ' - newsletter.dec@gmail.com', 'value': 'act_144820695632039'}, {
        'label': ' - Robby Emm',
        'value': 'act_409096799890818'
      }, {'label': ' - Robert Connors', 'value': 'act_216958425857822'}, {
        'label': ' - Saber Dentária',
        'value': 'act_164956033993391'
      }, {
        'label': '910749832 - Madisson Jewellery',
        'value': 'act_917929551693459'
      }, {
        'label': 'Algarve Homes Lda - Algarve Homes',
        'value': 'act_101296624'
      }, {
        'label': 'All in One - Administração de Propriedades - All in One Property Management',
        'value': 'act_195302332'
      }, {
        'label': 'Altaro Software - Altaro Software',
        'value': 'act_350102627'
      }, {'label': 'APCS Lda - Algarve Lifestyle', 'value': 'act_163116210558401'}, {
        'label': 'ASQ - Amanda Cottonaro',
        'value': 'act_101117930004561'
      }, {
        'label': 'Eventticketscenter - ETC Clicks',
        'value': 'act_38746196'
      }, {
        'label': 'Eventticketscenter - ETC Instagram',
        'value': 'act_2529424570615183'
      }, {'label': 'Growme - D\'Alma Portuguesa', 'value': 'act_305855630212071'}, {
        'label': 'Growme - Eventeam',
        'value': 'act_1289402411201462'
      }, {'label': 'Growme - Growme', 'value': 'act_724068174594516'}, {
        'label': 'Growme - KW Ábaco',
        'value': 'act_1485205314942928'
      }, {'label': 'Growme - Spikes Restaurant', 'value': 'act_493840601110668'}, {
        'label': 'Growme - Stork',
        'value': 'act_184588619127921'
      }, {
        'label': 'Invesquart, Investimentos Imobiliários SA - Terraços de Quarteira',
        'value': 'act_10153921357390055'
      }, {
        'label': 'Ivo Pontes - Digital Marketing - Boavista Property Sales',
        'value': 'act_1853872738226738'
      }, {
        'label': 'Ivo Pontes - Digital Marketing - BUYME Property',
        'value': 'act_36326024'
      }, {
        'label': 'Ivo Pontes - Digital Marketing - Dream Wave',
        'value': 'act_361614272'
      }, {
        'label': 'Ivo Pontes - Digital Marketing - Glam Lashes',
        'value': 'act_1999260287021315'
      }, {
        'label': 'Ivo Pontes - Digital Marketing - Ivo Pontes - Marketing',
        'value': 'act_344731034'
      }, {
        'label': 'Ivo Pontes - Digital Marketing - Litográfis',
        'value': 'act_1991495421131135'
      }, {
        'label': 'Ivo Pontes - Digital Marketing - Maverick Tours',
        'value': 'act_2228682824082491'
      }, {
        'label': 'Ivo Pontes - Digital Marketing - Nobel Algarve',
        'value': 'act_1991341767813167'
      }, {
        'label': 'Ivo Pontes - Digital Marketing - Patterson Properties',
        'value': 'act_561118337624045'
      }, {
        'label': 'Ivo Pontes - Digital Marketing - Pera Premium Properties',
        'value': 'act_1946187985661879'
      }, {
        'label': 'Ivo Pontes - Digital Marketing - Prodentelab',
        'value': 'act_122212944957960'
      }, {
        'label': 'Ivo Pontes - Digital Marketing - Realeads Agency',
        'value': 'act_803997796668311'
      }, {
        'label': 'Ivo Pontes - Digital Marketing - Socialmaker',
        'value': 'act_1937768936503784'
      }, {
        'label': 'Ivo Pontes - Digital Marketing - VAP Real Estate',
        'value': 'act_10154334756813451'
      }, {
        'label': 'Moonshapes - Design & New Media, Lda - Proppy Advertising',
        'value': 'act_125192291278726'
      }, {
        'label': 'Moonshapes - Design & New Media, Lda - Ricardo Cruzes',
        'value': 'act_1588330317856082'
      }, {
        'label': 'Pirâmide de Fogo, LDA - Ricardo Gonçalves',
        'value': 'act_75421358'
      }, {
        'label': 'Premier Algarve - Premier Algarve',
        'value': 'act_734909276563680'
      }, {
        'label': 'Robby Emm\'s Business - 118461051876600',
        'value': 'act_118461051876600'
      }, {
        'label': 'Robert Connors\'s Business - Robert Connors',
        'value': 'act_775219349195910'
      }, {
        'label': 'StickerYou - 112640568940790',
        'value': 'act_112640568940790'
      }, {'label': 'Tambourine - 3550 South Ocean', 'value': 'act_1493530320712203'}, {
        'label': 'Tambourine - 54Thirty',
        'value': 'act_2465744840163584'
      }, {
        'label': 'Tambourine - Airtel Plaza Hotel and Conference Center',
        'value': 'act_1253848321347072'
      }, {'label': 'Tambourine - Alpine Inn', 'value': 'act_1421174734829165'}, {
        'label': 'Tambourine - Amara Cay',
        'value': 'act_1004549859610254'
      }, {
        'label': 'Tambourine - Avalon Beverly Hills',
        'value': 'act_818099391588636'
      }, {
        'label': 'Tambourine - Avalon Hotel Palm Springs',
        'value': 'act_820432728021969'
      }, {
        'label': 'Tambourine - Bahamas Out Islands Promotion Board',
        'value': 'act_712519065480003'
      }, {'label': 'Tambourine - Bahamasair', 'value': 'act_283504098915427'}, {
        'label': 'Tambourine - Battery Wharf',
        'value': 'act_839641782767730'
      }, {
        'label': 'Tambourine - Beach Enclave',
        'value': 'act_1561003310631570'
      }, {
        'label': 'Tambourine - Beach Walk Hotel Waikiki',
        'value': 'act_1299216810143556'
      }, {
        'label': 'Tambourine - Beachcomber Resort and Villas',
        'value': 'act_1851286311615896'
      }, {
        'label': 'Tambourine - Bear Mountain Inn and The Barn',
        'value': 'act_431736644065815'
      }, {
        'label': 'Tambourine - Bellasera Resort',
        'value': 'act_1499067126825189'
      }, {
        'label': 'Tambourine - Best Western',
        'value': 'act_1400415986911687'
      }, {
        'label': 'Tambourine - Best Western Cincinatti',
        'value': 'act_890912134431963'
      }, {
        'label': 'Tambourine - Best Western Plus Peppertree Bend',
        'value': 'act_1655107227887844'
      }, {
        'label': 'Tambourine - Best Western Plus Peppertree Nampa',
        'value': 'act_1559245807473987'
      }, {
        'label': 'Tambourine - Best Western Plus Peppertree Omak',
        'value': 'act_1559248934140341'
      }, {
        'label': 'Tambourine - Best Western Plus Peppertree Spokane',
        'value': 'act_1559249784140256'
      }, {
        'label': 'Tambourine - Bianca Sands',
        'value': 'act_1529834350415133'
      }, {
        'label': 'Tambourine - Blackbird Caye Resort',
        'value': 'act_347675392568008'
      }, {
        'label': 'Tambourine - Blue Horizons Grenada',
        'value': 'act_1370964112968825'
      }, {'label': 'Tambourine - BMOT Bahamas', 'value': 'act_1471714852893750'}, {
        'label': 'Tambourine - BMOT Latam',
        'value': 'act_1584615811603653'
      }, {
        'label': 'Tambourine - Broadway Plaza Hotel',
        'value': 'act_1335251529873417'
      }, {
        'label': 'Tambourine - Bungalows Key Largo',
        'value': 'act_1322372584494645'
      }, {
        'label': 'Tambourine - Caribbean Travel',
        'value': 'act_895651503833424'
      }, {'label': 'Tambourine - Casa Cupula', 'value': 'act_1136962346369004'}, {
        'label': 'Tambourine - Casa Legado',
        'value': 'act_1528678710530697'
      }, {
        'label': 'Tambourine - Chamberlain',
        'value': 'act_886653938066514'
      }, {
        'label': 'Tambourine - Chateau on the Lake Resort Spa & Convention Center',
        'value': 'act_1486891278042774'
      }, {
        'label': 'Tambourine - Chatham Bars Inn',
        'value': 'act_866036933461548'
      }, {
        'label': 'Tambourine - Chesapeake Hospitality',
        'value': 'act_1265544200177484'
      }, {
        'label': 'Tambourine - Closed Account',
        'value': 'act_2120359378261841'
      }, {
        'label': 'Tambourine - Colgate Inn',
        'value': 'act_1101625026569403'
      }, {
        'label': 'Tambourine - Comfort Suites ',
        'value': 'act_1375360189407258'
      }, {
        'label': 'Tambourine - Couples Resorts',
        'value': 'act_776524575746118'
      }, {
        'label': 'Tambourine - Cove Haven Resort',
        'value': 'act_704573129607930'
      }, {
        'label': 'Tambourine - Crockett Hotel',
        'value': 'act_1004126009652639'
      }, {
        'label': 'Tambourine - Crowne Plaza Executive Center',
        'value': 'act_1060218740710032'
      }, {
        'label': 'Tambourine - Crowne Plaza HY36 Midtown Manhattan',
        'value': 'act_1346865878711982'
      }, {
        'label': 'Tambourine - Crowne Plaza Milwaukee Airport',
        'value': 'act_1459073544157881'
      }, {
        'label': 'Tambourine - Crowne Plaza Ravinia',
        'value': 'act_414204916085771'
      }, {
        'label': 'Tambourine - Dakota Landing',
        'value': 'act_1375918079351102'
      }, {
        'label': 'Tambourine - Daytona Beach Resort',
        'value': 'act_207111600129915'
      }, {'label': 'Tambourine - Deer Path Inn', 'value': 'act_1240072612724643'}, {
        'label': 'Tambourine - Dentist Art',
        'value': 'act_798976376834271'
      }, {'label': 'Tambourine - Desoto', 'value': 'act_1345318072200096'}, {
        'label': 'Tambourine - Dewberry',
        'value': 'act_957704944294746'
      }, {
        'label': 'Tambourine - Diamondhead (Sunstream)',
        'value': 'act_1553002704764964'
      }, {
        'label': 'Tambourine - Divani Collection Hotels',
        'value': 'act_1394201890645047'
      }, {
        'label': 'Tambourine - Don\'t Use...',
        'value': 'act_39820917'
      }, {
        'label': 'Tambourine - DoubleTree By Hilton Orlando at SeaWorld',
        'value': 'act_1420423131356256'
      }, {
        'label': 'Tambourine - Doubletree Philly',
        'value': 'act_1036968616368378'
      }, {
        'label': 'Tambourine - DoubleTree Syracuse',
        'value': 'act_1198500593548512'
      }, {'label': 'Tambourine - Dream Inn', 'value': 'act_1161743173890921'}, {
        'label': 'Tambourine - Eagles Ridge',
        'value': 'act_1379150049031225'
      }, {
        'label': 'Tambourine - East Town Kitchen & Bar',
        'value': 'act_2408847735824363'
      }, {'label': 'Tambourine - Edge Hotel', 'value': 'act_877122855686289'}, {
        'label': 'Tambourine - Edwin Hotel',
        'value': 'act_1003430439722196'
      }, {
        'label': 'Tambourine - El Conquistador Tucson, A Hilton Resort',
        'value': 'act_1060224994042740'
      }, {
        'label': 'Tambourine - El Tropicano',
        'value': 'act_614435182341891'
      }, {
        'label': 'Tambourine - Embassy Suites',
        'value': 'act_1289769817754922'
      }, {
        'label': 'Tambourine - Embassy Suites Lake Buena Vista',
        'value': 'act_1097269893671583'
      }, {'label': 'Tambourine - EMPTY', 'value': 'act_314201092525669'}, {
        'label': 'Tambourine - EMPTY ACCOUNT',
        'value': 'act_1652502301547417'
      }, {
        'label': 'Tambourine - Empty Account',
        'value': 'act_747260362005873'
      }, {'label': 'Tambourine - Empty Account', 'value': 'act_649486618814880'}, {
        'label': 'Tambourine - Entre Cielos',
        'value': 'act_1659988320733068'
      }, {
        'label': 'Tambourine - EVEN HOTELS',
        'value': 'act_1298072173591353'
      }, {
        'label': 'Tambourine - Fairlane Hotel (Tambo)',
        'value': 'act_1659887394076494'
      }, {'label': 'Tambourine - Farmhouse Inn', 'value': 'act_1342258745839362'}, {
        'label': 'Tambourine - Fenwick',
        'value': 'act_1083483328383573'
      }, {
        'label': 'Tambourine - Florida Hotel & Conference Center',
        'value': 'act_1482151375183431'
      }, {
        'label': 'Tambourine - Fort Garry Hotel',
        'value': 'act_1036960103035896'
      }, {
        'label': 'Tambourine - Foxhall Resort',
        'value': 'act_756373104721663'
      }, {
        'label': 'Tambourine - French Quarter Inn',
        'value': 'act_1120930364638869'
      }, {
        'label': 'Tambourine - Fulton Lane Inn',
        'value': 'act_1627026647362569'
      }, {
        'label': 'Tambourine - Garden City Hotel',
        'value': 'act_341697039312315'
      }, {
        'label': 'Tambourine - Glen Cove Mansion',
        'value': 'act_1606002022798365'
      }, {
        'label': 'Tambourine - Go Paradise Island',
        'value': 'act_1378006585769584'
      }, {
        'label': 'Tambourine - Golden Nugget Atlantic City',
        'value': 'act_1222464747818763'
      }, {
        'label': 'Tambourine - Golden Plough Inn (USE THIS ONE)',
        'value': 'act_747260562005853'
      }, {'label': 'Tambourine - Grand Lucayan', 'value': 'act_1378642695693254'}, {
        'label': 'Tambourine - Gullwing',
        'value': 'act_1489530567778845'
      }, {
        'label': 'Tambourine - Hampton Inn Virginia Beach Oceanfront North',
        'value': 'act_1283196948412209'
      }, {
        'label': 'Tambourine - Harbor Court',
        'value': 'act_886654528066455'
      }, {
        'label': 'Tambourine - Harbor Hotel Provincetown',
        'value': 'act_1328317313900172'
      }, {
        'label': 'Tambourine - Harbour Village Bonaire',
        'value': 'act_797711587260942'
      }, {'label': 'Tambourine - Harbourtowne', 'value': 'act_882016168530291'}, {
        'label': 'Tambourine - Harbourview',
        'value': 'act_1236224699776101'
      }, {
        'label': 'Tambourine - Hard Rock Hotel Daytona Beach',
        'value': 'act_1499068490158386'
      }, {
        'label': 'Tambourine - Harvest Inn (Woodside)',
        'value': 'act_224557391639574'
      }, {
        'label': 'Tambourine - Haven Nightclub',
        'value': 'act_1222480127817225'
      }, {
        'label': 'Tambourine - Hermosa Inn',
        'value': 'act_679038155862394'
      }, {
        'label': 'Tambourine - Hilton Frontenac St. Louis',
        'value': 'act_1523705377735972'
      }, {
        'label': 'Tambourine - Holiday Inn Asheville',
        'value': 'act_886716298060278'
      }, {
        'label': 'Tambourine - Holiday Inn Columbia',
        'value': 'act_1060229534042286'
      }, {
        'label': 'Tambourine - Holiday Inn Tulsa City Center',
        'value': 'act_295115484575355'
      }, {
        'label': 'Tambourine - Hollywood Hotel (Use This One)',
        'value': 'act_1512691278796107'
      }, {
        'label': 'Tambourine - Hotel Alba',
        'value': 'act_813427722352310'
      }, {
        'label': 'Tambourine - Hotel Chicago West Loop',
        'value': 'act_704593179992946'
      }, {
        'label': 'Tambourine - Hotel Clermont (Tambourine Account)',
        'value': 'act_293271974663223'
      }, {
        'label': 'Tambourine - Hotel EPIK',
        'value': 'act_1622233397841894'
      }, {
        'label': 'Tambourine - Hotel Galvez and Spa',
        'value': 'act_1919427091694562'
      }, {'label': 'Tambourine - Hotel Gibbs', 'value': 'act_1891690341122370'}, {
        'label': 'Tambourine - Hotel Hayden',
        'value': 'act_1207845282614043'
      }, {
        'label': 'Tambourine - Hotel Hendricks',
        'value': 'act_239958420233291'
      }, {'label': 'Tambourine - Hotel Henri', 'value': 'act_1139135109485061'}, {
        'label': 'Tambourine - Hotel Hugo',
        'value': 'act_1374293829487547'
      }, {
        'label': 'Tambourine - Hotel Indigo Athens',
        'value': 'act_1068447236553849'
      }, {
        'label': 'Tambourine - Hotel Indigo Baltimore',
        'value': 'act_1068441986554374'
      }, {
        'label': 'Tambourine - Hotel Modera',
        'value': 'act_1378626402202596'
      }, {
        'label': 'Tambourine - Hotel Northland Green Bay',
        'value': 'act_224114724969564'
      }, {
        'label': 'Tambourine - Hotel Pennsylvania NYC',
        'value': 'act_1034792963359132'
      }, {
        'label': 'Tambourine - Hotel Renew',
        'value': 'act_1555736351158266'
      }, {
        'label': 'Tambourine - Hotel Shattuck',
        'value': 'act_1896115877114623'
      }, {'label': 'Tambourine - Hotel Simone', 'value': 'act_668566936988933'}, {
        'label': 'Tambourine - Hotel Spero',
        'value': 'act_2232935933418389'
      }, {'label': 'Tambourine - Hotel Trundle', 'value': 'act_1534607159937852'}, {
        'label': 'Tambourine - Hotel Zico',
        'value': 'act_1440253389567668'
      }, {'label': 'Tambourine - hotelesb3', 'value': 'act_890074547724453'}, {
        'label': 'Tambourine - HSMAI',
        'value': 'act_298367297753633'
      }, {'label': 'Tambourine - Hyde Resort', 'value': 'act_1144340452297860'}, {
        'label': 'Tambourine - Idle Awhile',
        'value': 'act_942742695790971'
      }, {
        'label': 'Tambourine - Indianapolis Airport Suites',
        'value': 'act_1627280490670518'
      }, {
        'label': 'Tambourine - Inn at 500 Capitol',
        'value': 'act_353834972185969'
      }, {
        'label': 'Tambourine - Inn at Carnall Hall',
        'value': 'act_1335075903224313'
      }, {
        'label': 'Tambourine - Inn at the 5th',
        'value': 'act_420758338559987'
      }, {
        'label': 'Tambourine - Intercontinental Buckhead Atlanta',
        'value': 'act_1402660783132491'
      }, {
        'label': 'Tambourine - Intercontinental San Diego',
        'value': 'act_240416123351289'
      }, {
        'label': 'Tambourine - International Palms Cocoa Beach',
        'value': 'act_1036341619764411'
      }, {
        'label': 'Tambourine - International Palms Orlando',
        'value': 'act_1036330599765513'
      }, {
        'label': 'Tambourine - Ivey Spencer Leadership Centre',
        'value': 'act_344890926351806'
      }, {
        'label': 'Tambourine - Jackson Hole Lodge',
        'value': 'act_378173482773663'
      }, {
        'label': 'Tambourine - John Rutledge House',
        'value': 'act_1627036424028258'
      }, {
        'label': 'Tambourine - JW Marriott Nashville',
        'value': 'act_1511211012277467'
      }, {
        'label': 'Tambourine - Kings Courtyard Inn',
        'value': 'act_1627034467361787'
      }, {'label': 'Tambourine - Kolbe Hotel Rome', 'value': 'act_877701692414652'}, {
        'label': 'Tambourine - L Hotel',
        'value': 'act_1147453978653174'
      }, {
        'label': 'Tambourine - La Siesta (Ocean Properties / Islamorada Resort Company)',
        'value': 'act_1593313240733910'
      }, {
        'label': 'Tambourine - Lani Kai Island Resort',
        'value': 'act_1572596326138935'
      }, {
        'label': 'Tambourine - Le Parc Suites Hotel',
        'value': 'act_1259286414136596'
      }, {
        'label': 'Tambourine - Le Soleil d’Or (Use This One)',
        'value': 'act_1438244772907425'
      }, {
        'label': 'Tambourine - Litchfield Inn-USE THIS ONE',
        'value': 'act_1457536790978223'
      }, {
        'label': 'Tambourine - Live! Casino & Hotel',
        'value': 'act_243310363288974'
      }, {
        'label': 'Tambourine - Lodge of 4 Seasons',
        'value': 'act_1393152667416636'
      }, {
        'label': 'Tambourine - Lotte New York Palace',
        'value': 'act_1405106532887916'
      }, {
        'label': 'Tambourine - Luxe Hotels',
        'value': 'act_183157635732429'
      }, {
        'label': 'Tambourine - Luxe Rodeo Drive Hotel',
        'value': 'act_214741535983131'
      }, {
        'label': 'Tambourine - Luxe Sunset Boulevard Hotel',
        'value': 'act_274693979739414'
      }, {
        'label': 'Tambourine - Manhattan Times Square',
        'value': 'act_1083392511725988'
      }, {'label': 'Tambourine - Marin Suites', 'value': 'act_1623052407759993'}, {
        'label': 'Tambourine - Marlin Bay',
        'value': 'act_319755292200395'
      }, {'label': 'Tambourine - Menlo Park ', 'value': 'act_255907761276739'}, {
        'label': 'Tambourine - Mission Point',
        'value': 'act_1585429884855579'
      }, {
        'label': 'Tambourine - Montrose West Hollywood',
        'value': 'act_1012433495488557'
      }, {'label': 'Tambourine - My St. Kitts', 'value': 'act_1374750919417112'}, {
        'label': 'Tambourine - Naples Bay',
        'value': 'act_1353149074750329'
      }, {
        'label': 'Tambourine - Nationwide Hotel',
        'value': 'act_866071910124717'
      }, {'label': 'Tambourine - Newpark Resort', 'value': 'act_839677322764176'}, {
        'label': 'Tambourine - Nihiwatu',
        'value': 'act_726133940785182'
      }, {
        'label': 'Tambourine - Nob Hill Hotel (San Fran)',
        'value': 'act_1622001904531710'
      }, {
        'label': 'Tambourine - Novo',
        'value': 'act_372938130210205'
      }, {
        'label': 'Tambourine - Ocean Edge Resort & Golf Club',
        'value': 'act_555453241623281'
      }, {
        'label': 'Tambourine - Oceana',
        'value': 'act_1012430965488810'
      }, {
        'label': 'Tambourine - Oceanside Inn (Sunstream)',
        'value': 'act_1535412983190603'
      }, {
        'label': 'Tambourine - Online Vacation Center',
        'value': 'act_1044847918913781'
      }, {
        'label': 'Tambourine - Overton Hotel',
        'value': 'act_1374838376137792'
      }, {
        'label': 'Tambourine - Palms Hotel (Charlestowne Hotels)',
        'value': 'act_1526026867462548'
      }, {'label': 'Tambourine - Paper Factory', 'value': 'act_1360468747351695'}, {
        'label': 'Tambourine - Park James',
        'value': 'act_1031128503703905'
      }, {
        'label': 'Tambourine - Park Shore Resort (Use This One)',
        'value': 'act_1505354436196458'
      }, {'label': 'Tambourine - Paws Up', 'value': 'act_2193093957447496'}, {
        'label': 'Tambourine - Peddlers Village',
        'value': 'act_992645074134066'
      }, {
        'label': 'Tambourine - Pelican (Ocean Properties / Islamorada Resort Company)',
        'value': 'act_1593314817400419'
      }, {
        'label': 'Tambourine - Perdido Beach Resort',
        'value': 'act_202690767242840'
      }, {
        'label': 'Tambourine - Perrine',
        'value': 'act_2466598836908637'
      }, {
        'label': 'Tambourine - Perry\'s Ocean Edge Resort (Daytona)',
        'value': 'act_1594363437295557'
      }, {
        'label': 'Tambourine - Pier 66, Hotel & Marina',
        'value': 'act_322925435180806'
      }, {'label': 'Tambourine - Planters Inn', 'value': 'act_1367068556691714'}, {
        'label': 'Tambourine - Plunge',
        'value': 'act_936479293083978'
      }, {
        'label': 'Tambourine - Pointe Estero Resort (Sunstream)',
        'value': 'act_1489532807778621'
      }, {
        'label': 'Tambourine - Port of The Islands (Sunstream)',
        'value': 'act_1535377433194158'
      }, {
        'label': 'Tambourine - Postcard Inn (Ocean Properties / Islamorada Resort Company)',
        'value': 'act_1593315767400324'
      }, {
        'label': 'Tambourine - Postcard Inn St Pete',
        'value': 'act_1079837832081456'
      }, {'label': 'Tambourine - Pueblo Bonito', 'value': 'act_916100948455146'}, {
        'label': 'Tambourine - Quirk Hotel',
        'value': 'act_866965323368709'
      }, {
        'label': 'Tambourine - Rancho Pescadero',
        'value': 'act_1326038817461355'
      }, {'label': 'Tambourine - Reefs Bermuda', 'value': 'act_918363614895546'}, {
        'label': 'Tambourine - Renwick',
        'value': 'act_1660044580727442'
      }, {'label': 'Tambourine - Riverwalk', 'value': 'act_794987357233173'}, {
        'label': 'Tambourine - Rosedon Hotel',
        'value': 'act_1586371981428036'
      }, {
        'label': 'Tambourine - Salmon Falls Resort',
        'value': 'act_1474953959236506'
      }, {
        'label': 'Tambourine - Sandyport Beach Resort',
        'value': 'act_1410360145695888'
      }, {
        'label': 'Tambourine - Santa Fe Sage Inn',
        'value': 'act_1566708913394343'
      }, {
        'label': 'Tambourine - Seacoast Suites',
        'value': 'act_1379695208762382'
      }, {
        'label': 'Tambourine - Seascape Beach Resort',
        'value': 'act_790839404601833'
      }, {
        'label': 'Tambourine - Seaview Dolce Hotel',
        'value': 'act_780832715315304'
      }, {
        'label': 'Tambourine - Sedona Rouge',
        'value': 'act_284141875436981'
      }, {
        'label': 'Tambourine - Seven Stars Resort',
        'value': 'act_828684483863460'
      }, {'label': 'Tambourine - Shaka Bungalow', 'value': 'act_991940274204546'}, {
        'label': 'Tambourine - Shem Creek',
        'value': 'act_1581731765225391'
      }, {
        'label': 'Tambourine - Shem Creek Inn (Use this one)',
        'value': 'act_1367089736689596'
      }, {
        'label': 'Tambourine - Shire Woodstock',
        'value': 'act_229555101256798'
      }, {
        'label': 'Tambourine - Shore Hotel',
        'value': 'act_1399765490088687'
      }, {'label': 'Tambourine - Shores Of Panama', 'value': 'act_881484142187665'}, {
        'label': 'Tambourine - Showboat',
        'value': 'act_1053447761387130'
      }, {
        'label': 'Tambourine - Silversands Grenada',
        'value': 'act_267510537402180'
      }, {
        'label': 'Tambourine - Skylonda Lodge',
        'value': 'act_2055890528061118'
      }, {
        'label': 'Tambourine - South Shore (Use This One)',
        'value': 'act_1070465859685320'
      }, {
        'label': 'Tambourine - Sparrow',
        'value': 'act_2591480720880844'
      }, {
        'label': 'Tambourine - St Croix Wisconsin Casino',
        'value': 'act_299673473977105'
      }, {
        'label': 'Tambourine - St. Regis San Fran',
        'value': 'act_1005070869558153'
      }, {
        'label': 'Tambourine - Stanford Park Hotel',
        'value': 'act_1620304278034806'
      }, {
        'label': 'Tambourine - Stock Island Marina (Perry)',
        'value': 'act_999842650189213'
      }, {
        'label': 'Tambourine - Sun Viking Lodge',
        'value': 'act_2157828214529327'
      }, {
        'label': 'Tambourine - Surfside Beach Resort',
        'value': 'act_1367039620027941'
      }, {
        'label': 'Tambourine - Tambourine',
        'value': 'act_647771175659487'
      }, {
        'label': 'Tambourine - Terrace Grill (Dalmar Hotel)',
        'value': 'act_1050361451824189'
      }, {
        'label': 'Tambourine - Testing Testing',
        'value': 'act_1084286951636544'
      }, {
        'label': 'Tambourine - The Abernathy',
        'value': 'act_1205749946156910'
      }, {
        'label': 'Tambourine - The Alexander Wyndham (Use This One)',
        'value': 'act_369550780465566'
      }, {
        'label': 'Tambourine - The Artezen Hotel',
        'value': 'act_329322761004498'
      }, {
        'label': 'Tambourine - The Betsy Hotel',
        'value': 'act_1133455143386391'
      }, {
        'label': 'Tambourine - The Bristol Hotel',
        'value': 'act_472163516569675'
      }, {
        'label': 'Tambourine - The Brown Hotel',
        'value': 'act_1258335457565025'
      }, {
        'label': 'Tambourine - The Carillon Hotel',
        'value': 'act_831756113556297'
      }, {
        'label': 'Tambourine - The Cliff House at Pikes Peak',
        'value': 'act_1055682211163685'
      }, {
        'label': 'Tambourine - The Collector Luxury Inn & Gardens',
        'value': 'act_1117575118307727'
      }, {
        'label': 'Tambourine - The Colony Hotel',
        'value': 'act_1301452573253313'
      }, {
        'label': 'Tambourine - The Cove of Lake Geneva',
        'value': 'act_288967338695778'
      }, {
        'label': 'Tambourine - The Cutting Board Restaurant & Bar',
        'value': 'act_440107050095690'
      }, {'label': 'Tambourine - The Dalmar', 'value': 'act_1572574969474404'}, {
        'label': 'Tambourine - The Dominick',
        'value': 'act_364161414379804'
      }, {
        'label': 'Tambourine - The Dunmore',
        'value': 'act_499575570500398'
      }, {
        'label': 'Tambourine - The Ellery Hotel',
        'value': 'act_308442976533484'
      }, {
        'label': 'Tambourine - The Elliot House',
        'value': 'act_2251779851768518'
      }, {
        'label': 'Tambourine - The Fives Downtown Hotel',
        'value': 'act_1471690979562804'
      }, {
        'label': 'Tambourine - The Georgetown Inn',
        'value': 'act_1859125384183382'
      }, {
        'label': 'Tambourine - The Getaway Carmel',
        'value': 'act_1894902643952434'
      }, {
        'label': 'Tambourine - The Grafton on Sunset',
        'value': 'act_1600172496714651'
      }, {
        'label': 'Tambourine - The Gregory Hotel',
        'value': 'act_1535141059884462'
      }, {
        'label': 'Tambourine - The Hideaway Carmel',
        'value': 'act_236745823882280'
      }, {
        'label': 'Tambourine - The Inn at Newport Ranch',
        'value': 'act_2180833005541335'
      }, {
        'label': 'Tambourine - The Landings St. Lucia',
        'value': 'act_1156496074415631'
      }, {
        'label': 'Tambourine - The Marker',
        'value': 'act_2094497950670226'
      }, {
        'label': 'Tambourine - The Menger Hotel',
        'value': 'act_1505985746133327'
      }, {
        'label': 'Tambourine - The Meridian Club',
        'value': 'act_1207804545951450'
      }, {
        'label': 'Tambourine - The Moorings Village and Spa',
        'value': 'act_1296913150373922'
      }, {
        'label': 'Tambourine - The Nest Palo Alto',
        'value': 'act_325568554800341'
      }, {
        'label': 'Tambourine - The Orchard Garden Hotel',
        'value': 'act_1404978626234040'
      }, {
        'label': 'Tambourine - The Orchard Hotel',
        'value': 'act_1404964642902105'
      }, {
        'label': 'Tambourine - The Paul Hotel NYC',
        'value': 'act_578319719241471'
      }, {
        'label': 'Tambourine - The Perry Hotel Key West',
        'value': 'act_1566837056714862'
      }, {
        'label': 'Tambourine - The Pierre',
        'value': 'act_484083755495106'
      }, {
        'label': 'Tambourine - The Press Hotel/Union',
        'value': 'act_268834480569116'
      }, {
        'label': 'Tambourine - The Redbury NYC',
        'value': 'act_239943663368874'
      }, {
        'label': 'Tambourine - The Reef Cocobeach',
        'value': 'act_1382261488697532'
      }, {
        'label': 'Tambourine - The Reef Playacar',
        'value': 'act_1381909515399764'
      }, {
        'label': 'Tambourine - The Reefs 28',
        'value': 'act_1609042099161024'
      }, {
        'label': 'Tambourine - The Roger New York',
        'value': 'act_334837257199803'
      }, {
        'label': 'Tambourine - The Scottsdale Plaza Resort',
        'value': 'act_1410343882364181'
      }, {
        'label': 'Tambourine - The Sewanee Inn',
        'value': 'act_1386823801382856'
      }, {
        'label': 'Tambourine - The Spectator',
        'value': 'act_1236225359776035'
      }, {
        'label': 'Tambourine - The Stella Hotel',
        'value': 'act_1233577033374201'
      }, {
        'label': 'Tambourine - The Stowehof',
        'value': 'act_483941028747979'
      }, {
        'label': 'Tambourine - The Tillary Hotel Brooklyn',
        'value': 'act_1480432575355311'
      }, {
        'label': 'Tambourine - The Tremont House',
        'value': 'act_288007888587634'
      }, {
        'label': 'Tambourine - The Wayfarer Los Angeles',
        'value': 'act_325537978077070'
      }, {
        'label': 'Tambourine - The Whitehall Houston',
        'value': 'act_1253740528024518'
      }, {
        'label': 'Tambourine - Tick Tock Travel',
        'value': 'act_816868111711764'
      }, {
        'label': 'Tambourine - Tides South Beach',
        'value': 'act_1032467650151808'
      }, {'label': 'Tambourine - Triton Hotel', 'value': 'act_886655484733026'}, {
        'label': 'Tambourine - Tropic Ocean',
        'value': 'act_208094363363999'
      }, {
        'label': 'Tambourine - Tru by Hilton Louisville Airport',
        'value': 'act_448468432282825'
      }, {
        'label': 'Tambourine - Trump',
        'value': 'act_923409654390942'
      }, {
        'label': 'Tambourine - TRYP by Wyndham Sebastian Hotel St. Augustine',
        'value': 'act_2042069992682084'
      }, {
        'label': 'Tambourine - Tryp Maritime by Wyndham',
        'value': 'act_1045398695525370'
      }, {
        'label': 'Tambourine - TRYP\'s of Florida',
        'value': 'act_294390527907849'
      }, {
        'label': 'Tambourine - USC Raddison',
        'value': 'act_292104178089172'
      }, {
        'label': 'Tambourine - Vacation St. Maarten',
        'value': 'act_1378754279015870'
      }, {'label': 'Tambourine - Vail Valley', 'value': 'act_1040850019313571'}, {
        'label': 'Tambourine - Valhalla',
        'value': 'act_415469492366448'
      }, {'label': 'Tambourine - Vistal', 'value': 'act_273922629937634'}, {
        'label': 'Tambourine - Wards Marine',
        'value': 'act_1378760595676221'
      }, {
        'label': 'Tambourine - Waterstone Resort & Marina',
        'value': 'act_1421349457930290'
      }, {
        'label': 'Tambourine - Wentworth Mansion',
        'value': 'act_1615001611898406'
      }, {
        'label': 'Tambourine - Westward Look (Wyndham)',
        'value': 'act_2160259480953340'
      }, {
        'label': 'Tambourine - Williamsburg Hotel',
        'value': 'act_545315762954284'
      }, {
        'label': 'Tambourine - Wye River (Wyndham)',
        'value': 'act_275736839842610'
      }, {
        'label': 'Tambourine - Wye River Conference Center Wyndham',
        'value': 'act_641235282941479'
      }, {
        'label': 'Tambourine - Wyndham Clearwater',
        'value': 'act_1993062910808896'
      }, {
        'label': 'Tambourine - Wyndham Grand Orlando Bonnet Creek (Tambo)',
        'value': 'act_1645654608833106'
      }, {
        'label': 'Tambourine - Wyndham Grand Rio Mar',
        'value': 'act_1237412696415864'
      }, {
        'label': 'Tambourine - YVE Hotel Miami Downtown',
        'value': 'act_806065676125341'
      }, {
        'label': 'Tambourine 2 - Azul Rooftop Bar & Lounge',
        'value': 'act_429638094531866'
      }, {'label': 'Tambourine 2 - Burger Bar', 'value': 'act_282289159303518'}, {
        'label': 'Tambourine 2 - Caroline',
        'value': 'act_402240087180894'
      }, {
        'label': 'Tambourine 2 - Conner\'s Ft. Wayne',
        'value': 'act_224707868416517'
      }, {'label': 'Tambourine 2 - Copper Fox', 'value': 'act_368097677302201'}, {
        'label': 'Tambourine 2 - Corner Bar',
        'value': 'act_276013649758490'
      }, {
        'label': 'Tambourine 2 - Osteria Pronto',
        'value': 'act_2190320891216024'
      }, {
        'label': 'Tambourine 2 - Stella San Jac',
        'value': 'act_237876513776137'
      }, {
        'label': 'Tambourine 2 - Upstairs at Caroline',
        'value': 'act_1300277426815910'
      }, {
        'label': 'Tambourine 2 - Zombie Taco',
        'value': 'act_356434041606142'
      }, {'label': 'Yellowfish Travel Lda - Yellowfish Transfers', 'value': 'act_191682990895293'}],
      'parameterControl': {'allowOverride': true}
    }, {
      'type': 'SELECT_SINGLE',
      'name': 'action_attribution_windows',
      'displayName': 'Action Attribution Windows',
      'helpText': 'Select the attribution to report on',
      'integrations': {'ga': false},
      'options': [{'label': '1 Day Click', 'value': '1d_click'}, {
        'label': '1 Day Click + 1 Days View',
        'value': '1d_click,1d_view'
      }, {'label': '1 Day Click + 28 Days View', 'value': '1d_click,28d_view'}, {
        'label': '1 Day Click + 7 Days View',
        'value': '1d_click,7d_view'
      }, {'label': '1 Days View', 'value': '1d_view'}, {
        'label': '28 Days Click',
        'value': '28d_click'
      }, {
        'label': '28 Days Click + 1 Days View',
        'value': '28d_click,1d_view'
      }, {
        'label': '28 Days Click + 28 Days View',
        'value': '28d_click,28d_view'
      }, {'label': '28 Days Click + 7 Days View', 'value': '28d_click,7d_view'}, {
        'label': '28 Days View',
        'value': '28d_view'
      }, {'label': '7 Days Click', 'value': '7d_click'}, {
        'label': '7 Days Click + 1 Days View',
        'value': '7d_click,1d_view'
      }, {'label': '7 Days Click + 28 Days View', 'value': '7d_click,28d_view'}, {
        'label': '7 Days Click + 7 Days View',
        'value': '7d_click,7d_view'
      }, {'label': '7 Days View', 'value': '7d_view'}, {'label': 'Default - None (Fastest)', 'value': ''}],
      'parameterControl': {'allowOverride': true}
    }];
  }
  */

  async getConfig(connector: string, connectorApiType: string, organizationId: string, accountId: string) {
    // return request('connectors-' + connectorApiType.replace('_', '-') + '-config')
    return [
    {
        "type": "SELECT_MULTIPLE",
        "name": "account",
        "displayName": "Ads Account",
        "helpText": "Select the account you want to report on",
        "options": [
            {
                "label": " - Morgan Jones",
                "value": "act_1409739989158707"
            },
            {
                "label": "ASQ - Amanda Cottonaro",
                "value": "act_101117930004561"
            },
            {
                "label": "Eventticketscenter - ETC Clicks",
                "value": "act_38746196"
            },
            {
                "label": "Eventticketscenter - ETC Instagram",
                "value": "act_2529424570615183"
            },
            {
                "label": "Power My Analytics - Power My Analytics",
                "value": "act_530766864193549"
            },
            {
                "label": "StickerYou - StickerYou - 112640568940790",
                "value": "act_112640568940790"
            },
            {
                "label": "Tambourine - 3550 South Ocean",
                "value": "act_1493530320712203"
            },
            {
                "label": "Tambourine - 54Thirty",
                "value": "act_2465744840163584"
            },
            {
                "label": "Tambourine - Airtel Plaza Hotel and Conference Center",
                "value": "act_1253848321347072"
            },
            {
                "label": "Tambourine - Alpine Inn",
                "value": "act_1421174734829165"
            },
            {
                "label": "Tambourine - Amara Cay",
                "value": "act_1004549859610254"
            },
            {
                "label": "Tambourine - Avalon Beverly Hills",
                "value": "act_818099391588636"
            },
            {
                "label": "Tambourine - Avalon Hotel Palm Springs",
                "value": "act_820432728021969"
            },
            {
                "label": "Tambourine - Bahamas Out Islands Promotion Board",
                "value": "act_712519065480003"
            },
            {
                "label": "Tambourine - Bahamasair",
                "value": "act_283504098915427"
            },
            {
                "label": "Tambourine - Battery Wharf",
                "value": "act_839641782767730"
            },
            {
                "label": "Tambourine - Beach Enclave",
                "value": "act_1561003310631570"
            },
            {
                "label": "Tambourine - Beach Walk Hotel Waikiki",
                "value": "act_1299216810143556"
            },
            {
                "label": "Tambourine - Beachcomber Resort and Villas",
                "value": "act_1851286311615896"
            },
            {
                "label": "Tambourine - Bear Mountain Inn and The Barn",
                "value": "act_431736644065815"
            },
            {
                "label": "Tambourine - Bellasera Resort",
                "value": "act_1499067126825189"
            },
            {
                "label": "Tambourine - Best Western",
                "value": "act_1400415986911687"
            },
            {
                "label": "Tambourine - Best Western Cincinatti",
                "value": "act_890912134431963"
            },
            {
                "label": "Tambourine - Best Western Plus Peppertree Bend",
                "value": "act_1655107227887844"
            },
            {
                "label": "Tambourine - Best Western Plus Peppertree Nampa",
                "value": "act_1559245807473987"
            },
            {
                "label": "Tambourine - Best Western Plus Peppertree Omak",
                "value": "act_1559248934140341"
            },
            {
                "label": "Tambourine - Best Western Plus Peppertree Spokane",
                "value": "act_1559249784140256"
            },
            {
                "label": "Tambourine - Bianca Sands",
                "value": "act_1529834350415133"
            },
            {
                "label": "Tambourine - Blackbird Caye Resort",
                "value": "act_347675392568008"
            },
            {
                "label": "Tambourine - BMOT Bahamas",
                "value": "act_1471714852893750"
            },
            {
                "label": "Tambourine - BMOT France",
                "value": "act_915750018845297"
            },
            {
                "label": "Tambourine - BMOT Latam",
                "value": "act_1584615811603653"
            },
            {
                "label": "Tambourine - BMOT UK",
                "value": "act_244593093256613"
            },
            {
                "label": "Tambourine - Broadway Plaza Hotel",
                "value": "act_1335251529873417"
            },
            {
                "label": "Tambourine - Bungalows Key Largo",
                "value": "act_1322372584494645"
            },
            {
                "label": "Tambourine - Cal-a-Vie Health Spa",
                "value": "act_1545309565610253"
            },
            {
                "label": "Tambourine - Canvas",
                "value": "act_3248154991922311"
            },
            {
                "label": "Tambourine - Caribbean Travel",
                "value": "act_895651503833424"
            },
            {
                "label": "Tambourine - Casa Cupula",
                "value": "act_1136962346369004"
            },
            {
                "label": "Tambourine - Casa Legado",
                "value": "act_1528678710530697"
            },
            {
                "label": "Tambourine - Chamberlain",
                "value": "act_886653938066514"
            },
            {
                "label": "Tambourine - Chateau on the Lake Resort Spa & Convention Center",
                "value": "act_1486891278042774"
            },
            {
                "label": "Tambourine - Chatham Bars Inn",
                "value": "act_866036933461548"
            },
            {
                "label": "Tambourine - Chesapeake Hospitality",
                "value": "act_1265544200177484"
            },
            {
                "label": "Tambourine - Closed Account",
                "value": "act_2120359378261841"
            },
            {
                "label": "Tambourine - Colgate Inn",
                "value": "act_1101625026569403"
            },
            {
                "label": "Tambourine - Comfort Suites Paradise Island",
                "value": "act_1375360189407258"
            },
            {
                "label": "Tambourine - Couples Resorts",
                "value": "act_776524575746118"
            },
            {
                "label": "Tambourine - Cove Haven Resort",
                "value": "act_704573129607930"
            },
            {
                "label": "Tambourine - Coyote South",
                "value": "act_314201092525669"
            },
            {
                "label": "Tambourine - Crockett Hotel",
                "value": "act_1004126009652639"
            },
            {
                "label": "Tambourine - Crowne Plaza Executive Center",
                "value": "act_1060218740710032"
            },
            {
                "label": "Tambourine - Crowne Plaza HY36 Midtown Manhattan",
                "value": "act_1346865878711982"
            },
            {
                "label": "Tambourine - Crowne Plaza Milwaukee Airport",
                "value": "act_1459073544157881"
            },
            {
                "label": "Tambourine - Crowne Plaza Ravinia",
                "value": "act_414204916085771"
            },
            {
                "label": "Tambourine - Dakota Landing",
                "value": "act_1375918079351102"
            },
            {
                "label": "Tambourine - Daytona Beach Resort",
                "value": "act_207111600129915"
            },
            {
                "label": "Tambourine - Deer Path Inn",
                "value": "act_1240072612724643"
            },
            {
                "label": "Tambourine - Dentist Art",
                "value": "act_798976376834271"
            },
            {
                "label": "Tambourine - Desoto",
                "value": "act_1345318072200096"
            },
            {
                "label": "Tambourine - Dewberry",
                "value": "act_957704944294746"
            },
            {
                "label": "Tambourine - Diamondhead (Sunstream)",
                "value": "act_1553002704764964"
            },
            {
                "label": "Tambourine - Divani Collection Hotels",
                "value": "act_1394201890645047"
            },
            {
                "label": "Tambourine - Don't Use...",
                "value": "act_39820917"
            },
            {
                "label": "Tambourine - DoubleTree By Hilton Orlando at SeaWorld",
                "value": "act_1420423131356256"
            },
            {
                "label": "Tambourine - Doubletree Philly",
                "value": "act_1036968616368378"
            },
            {
                "label": "Tambourine - DoubleTree Syracuse",
                "value": "act_1198500593548512"
            },
            {
                "label": "Tambourine - Dream Inn",
                "value": "act_1161743173890921"
            },
            {
                "label": "Tambourine - Eagles Ridge",
                "value": "act_1379150049031225"
            },
            {
                "label": "Tambourine - East Town Kitchen & Bar",
                "value": "act_2408847735824363"
            },
            {
                "label": "Tambourine - Edge Hotel",
                "value": "act_877122855686289"
            },
            {
                "label": "Tambourine - Edwin Hotel",
                "value": "act_1003430439722196"
            },
            {
                "label": "Tambourine - El Conquistador Tucson, A Hilton Resort",
                "value": "act_1060224994042740"
            },
            {
                "label": "Tambourine - El Tropicano",
                "value": "act_614435182341891"
            },
            {
                "label": "Tambourine - Ella's Table",
                "value": "act_624693701601250"
            },
            {
                "label": "Tambourine - Ellington's Mid Way Bar & Grill",
                "value": "act_1058066611212386"
            },
            {
                "label": "Tambourine - Embassy Suites",
                "value": "act_1289769817754922"
            },
            {
                "label": "Tambourine - Embassy Suites Lake Buena Vista",
                "value": "act_1097269893671583"
            },
            {
                "label": "Tambourine - Empty Account",
                "value": "act_649486618814880"
            },
            {
                "label": "Tambourine - Empty Account",
                "value": "act_747260362005873"
            },
            {
                "label": "Tambourine - Entre Cielos",
                "value": "act_1659988320733068"
            },
            {
                "label": "Tambourine - EVEN HOTELS",
                "value": "act_1298072173591353"
            },
            {
                "label": "Tambourine - Fairlane Hotel (Tambo)",
                "value": "act_1659887394076494"
            },
            {
                "label": "Tambourine - Farmhouse Inn",
                "value": "act_1342258745839362"
            },
            {
                "label": "Tambourine - Fenwick",
                "value": "act_1083483328383573"
            },
            {
                "label": "Tambourine - Fisherman's Cove",
                "value": "act_774912593069462"
            },
            {
                "label": "Tambourine - Florida Hotel & Conference Center",
                "value": "act_1482151375183431"
            },
            {
                "label": "Tambourine - Fort Garry Hotel",
                "value": "act_1036960103035896"
            },
            {
                "label": "Tambourine - Foxhall Resort",
                "value": "act_756373104721663"
            },
            {
                "label": "Tambourine - French Quarter Inn",
                "value": "act_1120930364638869"
            },
            {
                "label": "Tambourine - Fulton Lane Inn",
                "value": "act_1627026647362569"
            },
            {
                "label": "Tambourine - Garden City Hotel",
                "value": "act_341697039312315"
            },
            {
                "label": "Tambourine - Glen Cove Mansion",
                "value": "act_1606002022798365"
            },
            {
                "label": "Tambourine - Go Paradise Island",
                "value": "act_1378006585769584"
            },
            {
                "label": "Tambourine - Golden Nugget Atlantic City",
                "value": "act_1222464747818763"
            },
            {
                "label": "Tambourine - Golden Plough Inn (USE THIS ONE)",
                "value": "act_747260562005853"
            },
            {
                "label": "Tambourine - Grand Lucayan",
                "value": "act_1378642695693254"
            },
            {
                "label": "Tambourine - Gullwing",
                "value": "act_1489530567778845"
            },
            {
                "label": "Tambourine - Hampton Inn Virginia Beach Oceanfront North",
                "value": "act_1283196948412209"
            },
            {
                "label": "Tambourine - Harbor Court",
                "value": "act_886654528066455"
            },
            {
                "label": "Tambourine - Harbor Hotel Provincetown",
                "value": "act_1328317313900172"
            },
            {
                "label": "Tambourine - Harbour Village Bonaire",
                "value": "act_797711587260942"
            },
            {
                "label": "Tambourine - Harbourtowne",
                "value": "act_882016168530291"
            },
            {
                "label": "Tambourine - Harbourview",
                "value": "act_1236224699776101"
            },
            {
                "label": "Tambourine - Hard Rock Hotel Daytona Beach",
                "value": "act_1499068490158386"
            },
            {
                "label": "Tambourine - Harvest Inn",
                "value": "act_978068962633162"
            },
            {
                "label": "Tambourine - Harvest Inn (Woodside)",
                "value": "act_224557391639574"
            },
            {
                "label": "Tambourine - Haven Nightclub",
                "value": "act_1222480127817225"
            },
            {
                "label": "Tambourine - Hermosa Inn",
                "value": "act_679038155862394"
            },
            {
                "label": "Tambourine - Higgins Hotel & Conference Center",
                "value": "act_419188572095497"
            },
            {
                "label": "Tambourine - Hilton Frontenac St. Louis",
                "value": "act_1523705377735972"
            },
            {
                "label": "Tambourine - Hilton Philadelphia City Avenue",
                "value": "act_2250024575293478"
            },
            {
                "label": "Tambourine - Holiday Inn Asheville",
                "value": "act_886716298060278"
            },
            {
                "label": "Tambourine - Holiday Inn Columbia",
                "value": "act_1060229534042286"
            },
            {
                "label": "Tambourine - Holiday Inn Tulsa City Center",
                "value": "act_295115484575355"
            },
            {
                "label": "Tambourine - Hollywood Hotel (Use This One)",
                "value": "act_1512691278796107"
            },
            {
                "label": "Tambourine - Hotel Alba",
                "value": "act_813427722352310"
            },
            {
                "label": "Tambourine - Hotel Chicago West Loop",
                "value": "act_704593179992946"
            },
            {
                "label": "Tambourine - Hotel Clermont (Tambourine Account)",
                "value": "act_293271974663223"
            },
            {
                "label": "Tambourine - Hotel EPIK",
                "value": "act_1622233397841894"
            },
            {
                "label": "Tambourine - Hotel Galvez and Spa",
                "value": "act_1919427091694562"
            },
            {
                "label": "Tambourine - Hotel Gibbs",
                "value": "act_1891690341122370"
            },
            {
                "label": "Tambourine - Hotel Hayden",
                "value": "act_1207845282614043"
            },
            {
                "label": "Tambourine - Hotel Hendricks",
                "value": "act_239958420233291"
            },
            {
                "label": "Tambourine - Hotel Henri",
                "value": "act_1139135109485061"
            },
            {
                "label": "Tambourine - Hotel Hugo",
                "value": "act_1374293829487547"
            },
            {
                "label": "Tambourine - Hotel Indigo Athens",
                "value": "act_1068447236553849"
            },
            {
                "label": "Tambourine - Hotel Indigo Baltimore",
                "value": "act_1068441986554374"
            },
            {
                "label": "Tambourine - Hotel Maverick",
                "value": "act_1370964112968825"
            },
            {
                "label": "Tambourine - Hotel Modera",
                "value": "act_1378626402202596"
            },
            {
                "label": "Tambourine - Hotel Northland Green Bay",
                "value": "act_224114724969564"
            },
            {
                "label": "Tambourine - Hotel Pennsylvania NYC",
                "value": "act_1034792963359132"
            },
            {
                "label": "Tambourine - Hotel Renew",
                "value": "act_1555736351158266"
            },
            {
                "label": "Tambourine - Hotel Shattuck",
                "value": "act_1896115877114623"
            },
            {
                "label": "Tambourine - Hotel Simone",
                "value": "act_668566936988933"
            },
            {
                "label": "Tambourine - Hotel Spero",
                "value": "act_2232935933418389"
            },
            {
                "label": "Tambourine - Hotel Trundle",
                "value": "act_1534607159937852"
            },
            {
                "label": "Tambourine - Hotel Zico",
                "value": "act_1440253389567668"
            },
            {
                "label": "Tambourine - hotelesb3",
                "value": "act_890074547724453"
            },
            {
                "label": "Tambourine - HSMAI",
                "value": "act_298367297753633"
            },
            {
                "label": "Tambourine - Hyde Beach House",
                "value": "act_2548506248767722"
            },
            {
                "label": "Tambourine - Hyde Resort",
                "value": "act_1144340452297860"
            },
            {
                "label": "Tambourine - Idle Awhile",
                "value": "act_942742695790971"
            },
            {
                "label": "Tambourine - Indianapolis Airport Suites",
                "value": "act_1627280490670518"
            },
            {
                "label": "Tambourine - Inn at 500 Capitol",
                "value": "act_353834972185969"
            },
            {
                "label": "Tambourine - Inn at Carnall Hall",
                "value": "act_1335075903224313"
            },
            {
                "label": "Tambourine - Inn at the 5th",
                "value": "act_420758338559987"
            },
            {
                "label": "Tambourine - InterContinental Boston",
                "value": "act_1652502301547417"
            },
            {
                "label": "Tambourine - Intercontinental Buckhead Atlanta",
                "value": "act_1402660783132491"
            },
            {
                "label": "Tambourine - InterContinental Chicago Magnificent Mile",
                "value": "act_521865268562936"
            },
            {
                "label": "Tambourine - Intercontinental Houston",
                "value": "act_514195582778753"
            },
            {
                "label": "Tambourine - Intercontinental San Diego",
                "value": "act_240416123351289"
            },
            {
                "label": "Tambourine - International Palms Cocoa Beach",
                "value": "act_1036341619764411"
            },
            {
                "label": "Tambourine - International Palms Orlando",
                "value": "act_1036330599765513"
            },
            {
                "label": "Tambourine - Ivey Spencer Leadership Centre",
                "value": "act_344890926351806"
            },
            {
                "label": "Tambourine - Jackson Hole Lodge",
                "value": "act_378173482773663"
            },
            {
                "label": "Tambourine - John Rutledge House",
                "value": "act_1627036424028258"
            },
            {
                "label": "Tambourine - JW Marriott Nashville",
                "value": "act_1511211012277467"
            },
            {
                "label": "Tambourine - Kings Courtyard Inn",
                "value": "act_1627034467361787"
            },
            {
                "label": "Tambourine - Kolbe Hotel Rome",
                "value": "act_877701692414652"
            },
            {
                "label": "Tambourine - L Hotel",
                "value": "act_1147453978653174"
            },
            {
                "label": "Tambourine - La Siesta (Ocean Properties / Islamorada Resort Company)",
                "value": "act_1593313240733910"
            },
            {
                "label": "Tambourine - Lani Kai Island Resort",
                "value": "act_1572596326138935"
            },
            {
                "label": "Tambourine - Le Parc Suites Hotel",
                "value": "act_1259286414136596"
            },
            {
                "label": "Tambourine - Le Soleil d’Or (Use This One)",
                "value": "act_1438244772907425"
            },
            {
                "label": "Tambourine - Litchfield Inn-USE THIS ONE",
                "value": "act_1457536790978223"
            },
            {
                "label": "Tambourine - Live! Casino & Hotel",
                "value": "act_243310363288974"
            },
            {
                "label": "Tambourine - Lodge of 4 Seasons",
                "value": "act_1393152667416636"
            },
            {
                "label": "Tambourine - Lotte Hotel Seattle",
                "value": "act_1051776945277586"
            },
            {
                "label": "Tambourine - Lotte New York Palace",
                "value": "act_1405106532887916"
            },
            {
                "label": "Tambourine - Lovers Key Resort",
                "value": "act_472058176844334"
            },
            {
                "label": "Tambourine - Luxe Hotels",
                "value": "act_183157635732429"
            },
            {
                "label": "Tambourine - Luxe Life Hotel",
                "value": "act_1423319904491243"
            },
            {
                "label": "Tambourine - Luxe Sunset Boulevard Hotel",
                "value": "act_274693979739414"
            },
            {
                "label": "Tambourine - Manhattan Times Square",
                "value": "act_1083392511725988"
            },
            {
                "label": "Tambourine - Marcus Whitman",
                "value": "act_384284392295797"
            },
            {
                "label": "Tambourine - Marin Suites",
                "value": "act_1623052407759993"
            },
            {
                "label": "Tambourine - Marlin Bay",
                "value": "act_319755292200395"
            },
            {
                "label": "Tambourine - Menlo Park ",
                "value": "act_255907761276739"
            },
            {
                "label": "Tambourine - Mission Point",
                "value": "act_1585429884855579"
            },
            {
                "label": "Tambourine - Monterey Plaza Hotel & Spa",
                "value": "act_2648312968819210"
            },
            {
                "label": "Tambourine - Montrose West Hollywood",
                "value": "act_1012433495488557"
            },
            {
                "label": "Tambourine - My St. Kitts",
                "value": "act_1374750919417112"
            },
            {
                "label": "Tambourine - Naples Bay",
                "value": "act_1353149074750329"
            },
            {
                "label": "Tambourine - Nationwide Hotel",
                "value": "act_866071910124717"
            },
            {
                "label": "Tambourine - Newpark Resort",
                "value": "act_839677322764176"
            },
            {
                "label": "Tambourine - Nihiwatu",
                "value": "act_726133940785182"
            },
            {
                "label": "Tambourine - Nob Hill Hotel (San Fran)",
                "value": "act_1622001904531710"
            },
            {
                "label": "Tambourine - Novo",
                "value": "act_372938130210205"
            },
            {
                "label": "Tambourine - Ocean Edge Resort & Golf Club",
                "value": "act_555453241623281"
            },
            {
                "label": "Tambourine - Oceana",
                "value": "act_1012430965488810"
            },
            {
                "label": "Tambourine - Oceanside Inn (Sunstream)",
                "value": "act_1535412983190603"
            },
            {
                "label": "Tambourine - Online Vacation Center",
                "value": "act_1044847918913781"
            },
            {
                "label": "Tambourine - Origin Hotel Lexington",
                "value": "act_583546735764537"
            },
            {
                "label": "Tambourine - Overton Hotel",
                "value": "act_1374838376137792"
            },
            {
                "label": "Tambourine - Palms Hotel (Charlestowne Hotels)",
                "value": "act_1526026867462548"
            },
            {
                "label": "Tambourine - Paper Factory",
                "value": "act_1360468747351695"
            },
            {
                "label": "Tambourine - Park James",
                "value": "act_1031128503703905"
            },
            {
                "label": "Tambourine - Park Shore Resort (Use This One)",
                "value": "act_1505354436196458"
            },
            {
                "label": "Tambourine - Paws Up",
                "value": "act_2193093957447496"
            },
            {
                "label": "Tambourine - Peddlers Village",
                "value": "act_992645074134066"
            },
            {
                "label": "Tambourine - Pelican (Ocean Properties / Islamorada Resort Company)",
                "value": "act_1593314817400419"
            },
            {
                "label": "Tambourine - Pelican Landing",
                "value": "act_573839590041493"
            },
            {
                "label": "Tambourine - Perdido Beach Resort",
                "value": "act_202690767242840"
            },
            {
                "label": "Tambourine - Perrine",
                "value": "act_2466598836908637"
            },
            {
                "label": "Tambourine - Perry's Ocean Edge Resort (Daytona)",
                "value": "act_1594363437295557"
            },
            {
                "label": "Tambourine - Pier 66 Hotel",
                "value": "act_322925435180806"
            },
            {
                "label": "Tambourine - Pier 66 Marina",
                "value": "act_522688848568446"
            },
            {
                "label": "Tambourine - Planters Inn",
                "value": "act_1367068556691714"
            },
            {
                "label": "Tambourine - Plunge",
                "value": "act_936479293083978"
            },
            {
                "label": "Tambourine - Pointe Estero Resort (Sunstream)",
                "value": "act_1489532807778621"
            },
            {
                "label": "Tambourine - Port of The Islands (Sunstream)",
                "value": "act_1535377433194158"
            },
            {
                "label": "Tambourine - Postcard Inn (Ocean Properties / Islamorada Resort Company)",
                "value": "act_1593315767400324"
            },
            {
                "label": "Tambourine - Postcard Inn St Pete",
                "value": "act_1079837832081456"
            },
            {
                "label": "Tambourine - Pueblo Bonito",
                "value": "act_916100948455146"
            },
            {
                "label": "Tambourine - Quirk Hotel",
                "value": "act_866965323368709"
            },
            {
                "label": "Tambourine - Ramada Williston",
                "value": "act_342590236775309"
            },
            {
                "label": "Tambourine - Rancho Pescadero",
                "value": "act_1326038817461355"
            },
            {
                "label": "Tambourine - Reefs Bermuda",
                "value": "act_918363614895546"
            },
            {
                "label": "Tambourine - Renwick",
                "value": "act_1660044580727442"
            },
            {
                "label": "Tambourine - Riverwalk",
                "value": "act_794987357233173"
            },
            {
                "label": "Tambourine - Rosedon Hotel",
                "value": "act_1586371981428036"
            },
            {
                "label": "Tambourine - Safina Restaurant",
                "value": "act_422858835098689"
            },
            {
                "label": "Tambourine - Salmon Falls Resort",
                "value": "act_1474953959236506"
            },
            {
                "label": "Tambourine - Sandyport Beach Resort",
                "value": "act_1410360145695888"
            },
            {
                "label": "Tambourine - Santa Fe Sage Inn",
                "value": "act_1566708913394343"
            },
            {
                "label": "Tambourine - Seacoast Suites",
                "value": "act_1379695208762382"
            },
            {
                "label": "Tambourine - Seascape Beach Resort",
                "value": "act_790839404601833"
            },
            {
                "label": "Tambourine - Seaview Dolce Hotel",
                "value": "act_780832715315304"
            },
            {
                "label": "Tambourine - Sedona Rouge",
                "value": "act_284141875436981"
            },
            {
                "label": "Tambourine - Seven Stars Resort",
                "value": "act_828684483863460"
            },
            {
                "label": "Tambourine - Shaka Bungalow",
                "value": "act_991940274204546"
            },
            {
                "label": "Tambourine - Shem Creek",
                "value": "act_1581731765225391"
            },
            {
                "label": "Tambourine - Shem Creek Inn (Use this one)",
                "value": "act_1367089736689596"
            },
            {
                "label": "Tambourine - Sheraton Valley Forge",
                "value": "act_3166629003566956"
            },
            {
                "label": "Tambourine - Shire Woodstock",
                "value": "act_229555101256798"
            },
            {
                "label": "Tambourine - Shore Hotel",
                "value": "act_1399765490088687"
            },
            {
                "label": "Tambourine - Shores Of Panama",
                "value": "act_881484142187665"
            },
            {
                "label": "Tambourine - Showboat",
                "value": "act_1053447761387130"
            },
            {
                "label": "Tambourine - Silversands Grenada",
                "value": "act_267510537402180"
            },
            {
                "label": "Tambourine - Skylonda Lodge",
                "value": "act_2055890528061118"
            },
            {
                "label": "Tambourine - South Shore (Use This One)",
                "value": "act_1070465859685320"
            },
            {
                "label": "Tambourine - Sparrow",
                "value": "act_2591480720880844"
            },
            {
                "label": "Tambourine - St Croix Wisconsin Casino",
                "value": "act_299673473977105"
            },
            {
                "label": "Tambourine - St. Regis San Fran",
                "value": "act_1005070869558153"
            },
            {
                "label": "Tambourine - Stanford Park Hotel",
                "value": "act_1620304278034806"
            },
            {
                "label": "Tambourine - Stock Island Marina (Perry)",
                "value": "act_999842650189213"
            },
            {
                "label": "Tambourine - Sun Viking Lodge",
                "value": "act_2157828214529327"
            },
            {
                "label": "Tambourine - Surfside Beach Resort",
                "value": "act_1367039620027941"
            },
            {
                "label": "Tambourine - Tambourine",
                "value": "act_647771175659487"
            },
            {
                "label": "Tambourine - Temecula Creek Inn",
                "value": "act_697097977465402"
            },
            {
                "label": "Tambourine - Terrace Grill (Dalmar Hotel)",
                "value": "act_1050361451824189"
            },
            {
                "label": "Tambourine - The Abernathy",
                "value": "act_1205749946156910"
            },
            {
                "label": "Tambourine - The Alexander Wyndham (Use This One)",
                "value": "act_369550780465566"
            },
            {
                "label": "Tambourine - The Artezen Hotel",
                "value": "act_329322761004498"
            },
            {
                "label": "Tambourine - The Beeman Hotel",
                "value": "act_405624440316822"
            },
            {
                "label": "Tambourine - The Betsy Hotel",
                "value": "act_1133455143386391"
            },
            {
                "label": "Tambourine - The Bristol Hotel",
                "value": "act_472163516569675"
            },
            {
                "label": "Tambourine - The Brown Hotel",
                "value": "act_1258335457565025"
            },
            {
                "label": "Tambourine - The Carillon Hotel",
                "value": "act_831756113556297"
            },
            {
                "label": "Tambourine - The Cliff House at Pikes Peak",
                "value": "act_1055682211163685"
            },
            {
                "label": "Tambourine - The Collector Luxury Inn & Gardens",
                "value": "act_1117575118307727"
            },
            {
                "label": "Tambourine - The Colony Hotel",
                "value": "act_1301452573253313"
            },
            {
                "label": "Tambourine - The Cove of Lake Geneva",
                "value": "act_288967338695778"
            },
            {
                "label": "Tambourine - The Cutting Board Restaurant & Bar",
                "value": "act_440107050095690"
            },
            {
                "label": "Tambourine - The Dalmar",
                "value": "act_1572574969474404"
            },
            {
                "label": "Tambourine - The Dominick",
                "value": "act_364161414379804"
            },
            {
                "label": "Tambourine - The Dunmore",
                "value": "act_499575570500398"
            },
            {
                "label": "Tambourine - The Ellery Hotel",
                "value": "act_308442976533484"
            },
            {
                "label": "Tambourine - The Elliot House",
                "value": "act_2251779851768518"
            },
            {
                "label": "Tambourine - The Fives Downtown Hotel",
                "value": "act_1471690979562804"
            },
            {
                "label": "Tambourine - The Georgetown Inn",
                "value": "act_1859125384183382"
            },
            {
                "label": "Tambourine - The Getaway Carmel",
                "value": "act_1894902643952434"
            },
            {
                "label": "Tambourine - The Gordon Hotel",
                "value": "act_782657195840341"
            },
            {
                "label": "Tambourine - The Grafton on Sunset",
                "value": "act_1600172496714651"
            },
            {
                "label": "Tambourine - The Gregory Hotel",
                "value": "act_1535141059884462"
            },
            {
                "label": "Tambourine - The Hideaway Carmel",
                "value": "act_236745823882280"
            },
            {
                "label": "Tambourine - The Inn at Elon",
                "value": "act_703964770105581"
            },
            {
                "label": "Tambourine - The Inn at Newport Ranch",
                "value": "act_2180833005541335"
            },
            {
                "label": "Tambourine - The Landings St. Lucia",
                "value": "act_1156496074415631"
            },
            {
                "label": "Tambourine - The Marker",
                "value": "act_2094497950670226"
            },
            {
                "label": "Tambourine - The Menger Hotel",
                "value": "act_1505985746133327"
            },
            {
                "label": "Tambourine - The Meridian Club",
                "value": "act_1207804545951450"
            },
            {
                "label": "Tambourine - The Moorings Village and Spa",
                "value": "act_1296913150373922"
            },
            {
                "label": "Tambourine - The Nest Palo Alto",
                "value": "act_325568554800341"
            },
            {
                "label": "Tambourine - The Orchard Garden Hotel",
                "value": "act_1404978626234040"
            },
            {
                "label": "Tambourine - The Orchard Hotel",
                "value": "act_1404964642902105"
            },
            {
                "label": "Tambourine - The Palms Hotel & Spa (Miami)",
                "value": "act_2793559620889473"
            },
            {
                "label": "Tambourine - The Palms Hotel & Spa | Miami",
                "value": "act_691455301454732"
            },
            {
                "label": "Tambourine - The Paul Hotel NYC",
                "value": "act_578319719241471"
            },
            {
                "label": "Tambourine - The Perry Hotel Key West",
                "value": "act_1566837056714862"
            },
            {
                "label": "Tambourine - The Pierre",
                "value": "act_484083755495106"
            },
            {
                "label": "Tambourine - The Press Hotel/Union",
                "value": "act_268834480569116"
            },
            {
                "label": "Tambourine - The Redbury NYC",
                "value": "act_239943663368874"
            },
            {
                "label": "Tambourine - The Reef Cocobeach",
                "value": "act_1382261488697532"
            },
            {
                "label": "Tambourine - The Reef Playacar",
                "value": "act_1381909515399764"
            },
            {
                "label": "Tambourine - The Reefs 28",
                "value": "act_1609042099161024"
            },
            {
                "label": "Tambourine - The Roger New York",
                "value": "act_334837257199803"
            },
            {
                "label": "Tambourine - The Scottsdale Plaza Resort",
                "value": "act_1410343882364181"
            },
            {
                "label": "Tambourine - The Sewanee Inn",
                "value": "act_1386823801382856"
            },
            {
                "label": "Tambourine - The Spectator",
                "value": "act_1236225359776035"
            },
            {
                "label": "Tambourine - The Stella Hotel",
                "value": "act_1233577033374201"
            },
            {
                "label": "Tambourine - The Stowehof",
                "value": "act_483941028747979"
            },
            {
                "label": "Tambourine - The Tavern",
                "value": "act_1084286951636544"
            },
            {
                "label": "Tambourine - The Tillary Hotel Brooklyn",
                "value": "act_1480432575355311"
            },
            {
                "label": "Tambourine - The Tremont House",
                "value": "act_288007888587634"
            },
            {
                "label": "Tambourine - The Wayfarer Los Angeles",
                "value": "act_325537978077070"
            },
            {
                "label": "Tambourine - The Wayfinder Hotel",
                "value": "act_540299783318298"
            },
            {
                "label": "Tambourine - The Weyanoke",
                "value": "act_1140013479522077"
            },
            {
                "label": "Tambourine - The Whitehall Houston",
                "value": "act_1253740528024518"
            },
            {
                "label": "Tambourine - Tick Tock Travel",
                "value": "act_816868111711764"
            },
            {
                "label": "Tambourine - Tides South Beach",
                "value": "act_1032467650151808"
            },
            {
                "label": "Tambourine - Triton Hotel",
                "value": "act_886655484733026"
            },
            {
                "label": "Tambourine - Tropic Ocean",
                "value": "act_208094363363999"
            },
            {
                "label": "Tambourine - Tru by Hilton Louisville Airport",
                "value": "act_448468432282825"
            },
            {
                "label": "Tambourine - Trump",
                "value": "act_923409654390942"
            },
            {
                "label": "Tambourine - TRYP by Wyndham Sebastian Hotel St. Augustine",
                "value": "act_2042069992682084"
            },
            {
                "label": "Tambourine - Tryp Maritime by Wyndham",
                "value": "act_1045398695525370"
            },
            {
                "label": "Tambourine - TRYP's of Florida",
                "value": "act_294390527907849"
            },
            {
                "label": "Tambourine - Union Club Hotel",
                "value": "act_968451576889418"
            },
            {
                "label": "Tambourine - Union Teller Delicatessen",
                "value": "act_501860913646407"
            },
            {
                "label": "Tambourine - USC Raddison",
                "value": "act_292104178089172"
            },
            {
                "label": "Tambourine - Vacation St. Maarten",
                "value": "act_1378754279015870"
            },
            {
                "label": "Tambourine - Vail Valley",
                "value": "act_1040850019313571"
            },
            {
                "label": "Tambourine - Valhalla",
                "value": "act_415469492366448"
            },
            {
                "label": "Tambourine - Vistal",
                "value": "act_273922629937634"
            },
            {
                "label": "Tambourine - Vive Hotel Waikiki",
                "value": "act_2364542737090962"
            },
            {
                "label": "Tambourine - Vivian's Table",
                "value": "act_492284011718718"
            },
            {
                "label": "Tambourine - Vivo Resorts",
                "value": "act_1437407566408712"
            },
            {
                "label": "Tambourine - Wards Marine",
                "value": "act_1378760595676221"
            },
            {
                "label": "Tambourine - Waterstone Resort & Marina",
                "value": "act_1421349457930290"
            },
            {
                "label": "Tambourine - Wentworth Mansion",
                "value": "act_1615001611898406"
            },
            {
                "label": "Tambourine - Westward Look (Wyndham)",
                "value": "act_2160259480953340"
            },
            {
                "label": "Tambourine - Williamsburg Hotel",
                "value": "act_545315762954284"
            },
            {
                "label": "Tambourine - Wye River (Wyndham)",
                "value": "act_275736839842610"
            },
            {
                "label": "Tambourine - Wye River Conference Center Wyndham",
                "value": "act_641235282941479"
            },
            {
                "label": "Tambourine - Wyndham Clearwater",
                "value": "act_1993062910808896"
            },
            {
                "label": "Tambourine - Wyndham Grand Orlando Bonnet Creek (Tambo)",
                "value": "act_1645654608833106"
            },
            {
                "label": "Tambourine - Wyndham Grand Rio Mar",
                "value": "act_1237412696415864"
            },
            {
                "label": "Tambourine - Wyndham New Orleans French Quarter",
                "value": "act_441801296511261"
            },
            {
                "label": "Tambourine - YVE Hotel Miami Downtown",
                "value": "act_806065676125341"
            },
            {
                "label": "Tambourine - Z Ocean Hotel South Beach",
                "value": "act_631417127602496"
            },
            {
                "label": "Tambourine 2 - 54 Thirty Restaurant",
                "value": "act_542217703226468"
            },
            {
                "label": "Tambourine 2 - Acre 41",
                "value": "act_462706384378819"
            },
            {
                "label": "Tambourine 2 - Azul Rooftop Bar & Lounge",
                "value": "act_429638094531866"
            },
            {
                "label": "Tambourine 2 - Bitter's End Louisville",
                "value": "act_789156658202110"
            },
            {
                "label": "Tambourine 2 - Burger Bar Congress",
                "value": "act_282289159303518"
            },
            {
                "label": "Tambourine 2 - Burger Bar Fort Wayne",
                "value": "act_582794682574004"
            },
            {
                "label": "Tambourine 2 - Caroline",
                "value": "act_402240087180894"
            },
            {
                "label": "Tambourine 2 - Central Bar + Kitchen",
                "value": "act_468299733898122"
            },
            {
                "label": "Tambourine 2 - Conner's Ft. Wayne",
                "value": "act_224707868416517"
            },
            {
                "label": "Tambourine 2 - Conner's Kitchen + Bar Indianapolis",
                "value": "act_499010834029434"
            },
            {
                "label": "Tambourine 2 - Copper Fox",
                "value": "act_368097677302201"
            },
            {
                "label": "Tambourine 2 - Corinne Restaurant",
                "value": "act_572725440143330"
            },
            {
                "label": "Tambourine 2 - Corner Bar",
                "value": "act_276013649758490"
            },
            {
                "label": "Tambourine 2 - East Town Kitchen & Bar Restaurant",
                "value": "act_448746398992335"
            },
            {
                "label": "Tambourine 2 - Edge Rooftop & Bar",
                "value": "act_520386958592041"
            },
            {
                "label": "Tambourine 2 - Good Day Good Night",
                "value": "act_300154241392298"
            },
            {
                "label": "Tambourine 2 - Harvest Inn",
                "value": "act_291577832215329"
            },
            {
                "label": "Tambourine 2 - High Velocity Sports Bar",
                "value": "act_553915558731895"
            },
            {
                "label": "Tambourine 2 - Intercontinental Miami Hotel",
                "value": "act_2740768762808245"
            },
            {
                "label": "Tambourine 2 - Origin Hotel Red Rocks",
                "value": "act_563670564329285"
            },
            {
                "label": "Tambourine 2 - Osteria Pronto",
                "value": "act_2190320891216024"
            },
            {
                "label": "Tambourine 2 - Osteria Pronto Indy",
                "value": "act_540467809834821"
            },
            {
                "label": "Tambourine 2 - Otopia",
                "value": "act_2576581912576199"
            },
            {
                "label": "Tambourine 2 - Porch Kitchen & Bar Restaurant",
                "value": "act_511240516269740"
            },
            {
                "label": "Tambourine 2 - Repeal",
                "value": "act_2578732768858275"
            },
            {
                "label": "Tambourine 2 - Stella San Jac",
                "value": "act_237876513776137"
            },
            {
                "label": "Tambourine 2 - Stella Van Buren Restaurant",
                "value": "act_554813372015449"
            },
            {
                "label": "Tambourine 2 - The Atlantic Hotel",
                "value": "act_259700525100402"
            },
            {
                "label": "Tambourine 2 - Upstairs at Caroline",
                "value": "act_1300277426815910"
            },
            {
                "label": "Tambourine 2 - Zanzibar Austin",
                "value": "act_803267210409350"
            },
            {
                "label": "Tambourine 2 - Zombie Taco",
                "value": "act_356434041606142"
            },
            {
                "label": "Tambourine 2 - Zombie Taco Louisville",
                "value": "act_381814666030723"
            }
        ],
        "parameterControl": {
            "allowOverride": true
        }
    },
    {
        "type": "SELECT_SINGLE",
        "name": "action_attribution_windows",
        "displayName": "Action Attribution Windows",
        "helpText": "Select the attribution to report on",
        "integrations": {
            "ga": false
        },
        "options": [
            {
                "label": "1 Day Click",
                "value": "1d_click"
            },
            {
                "label": "1 Day Click + 1 Days View",
                "value": "1d_click,1d_view"
            },
            {
                "label": "1 Day Click + 28 Days View",
                "value": "1d_click,28d_view"
            },
            {
                "label": "1 Day Click + 7 Days View",
                "value": "1d_click,7d_view"
            },
            {
                "label": "1 Days View",
                "value": "1d_view"
            },
            {
                "label": "28 Days Click",
                "value": "28d_click"
            },
            {
                "label": "28 Days Click + 1 Days View",
                "value": "28d_click,1d_view"
            },
            {
                "label": "28 Days Click + 28 Days View",
                "value": "28d_click,28d_view"
            },
            {
                "label": "28 Days Click + 7 Days View",
                "value": "28d_click,7d_view"
            },
            {
                "label": "28 Days View",
                "value": "28d_view"
            },
            {
                "label": "7 Days Click",
                "value": "7d_click"
            },
            {
                "label": "7 Days Click + 1 Days View",
                "value": "7d_click,1d_view"
            },
            {
                "label": "7 Days Click + 28 Days View",
                "value": "7d_click,28d_view"
            },
            {
                "label": "7 Days Click + 7 Days View",
                "value": "7d_click,7d_view"
            },
            {
                "label": "7 Days View",
                "value": "7d_view"
            },
            {
                "label": "Default - None (Fastest)",
                "value": ""
            }
        ],
        "parameterControl": {
            "allowOverride": true
        }
    },
    {
        "type": "SELECT_SINGLE",
        "name": "currency",
        "displayName": "Currency",
        "helpText": "Select the currency symbol that you want to show in the report. If not found and Data Studio support it, please inform us. Be aware, this is not a conversion.",
        "options": [
            {
                "label": "USD - US Dollar ($)",
                "value": ""
            },
            {
                "label": "EUR - Euro (€)",
                "value": "EUR"
            },
            {
                "label": "GBP - British Pound Sterling (£)",
                "value": "GBP"
            },
            {
                "label": "ILS - Israeli New Shekel (₪)",
                "value": "ILS"
            },
            {
                "label": "AED - United Arab Emirates Dirham (dh)",
                "value": "AED"
            },
            {
                "label": "ALL - Albanian Lek (Lek)",
                "value": "ALL"
            },
            {
                "label": "ARS - Argentine Pesos ($)",
                "value": "ARS"
            },
            {
                "label": "AUD - Australian Dollar ($)",
                "value": "AUD"
            },
            {
                "label": "BDT - Bangladeshi Taka (৳)",
                "value": "BDT"
            },
            {
                "label": "BGN - Bulgarian Lev (lev)",
                "value": "BGN"
            },
            {
                "label": "BOB - Bolivian Boliviano (Bs)",
                "value": "BOB"
            },
            {
                "label": "BRL - Brazilian Real (R$)",
                "value": "BRL"
            },
            {
                "label": "CAD - Canadian Dollar ($)",
                "value": "CAD"
            },
            {
                "label": "CDF - Congolese Franc (FrCD)",
                "value": "CDF"
            },
            {
                "label": "CHF - Swiss Franc (CHF)",
                "value": "CHF"
            },
            {
                "label": "CLP - Chilean Peso ($)",
                "value": "CLP"
            },
            {
                "label": "CNY - Chinese Yuan (¥)",
                "value": "CNY"
            },
            {
                "label": "COP - Colombian Peso ($)",
                "value": "COP"
            },
            {
                "label": "CRC - Costa Rican Colon (₡)",
                "value": "CRC"
            },
            {
                "label": "CZK - Czech Koruna (Kč)",
                "value": "CZK"
            },
            {
                "label": "DKK - Danish Krone (kr.)",
                "value": "DKK"
            },
            {
                "label": "DOP - Dominican Peso (RD$)",
                "value": "DOP"
            },
            {
                "label": "EGP - Egyptian Pound (£)",
                "value": "EGP"
            },
            {
                "label": "ETB - Ethiopian Birr (Birr)",
                "value": "ETB"
            },
            {
                "label": "HKD - Hong Kong Dollar ($)",
                "value": "HKD"
            },
            {
                "label": "HRK - Croatian Kuna (kn)",
                "value": "HRK"
            },
            {
                "label": "HUF - Hungarian Forint (Ft)",
                "value": "HUF"
            },
            {
                "label": "IDR - Indonesian Rupiah (Rp)",
                "value": "IDR"
            },
            {
                "label": "INR - Indian Rupee (₹)",
                "value": "INR"
            },
            {
                "label": "IRR - Iranian Rial (Rial)",
                "value": "IRR"
            },
            {
                "label": "ISK - Icelandic Krona (kr)",
                "value": "ISK"
            },
            {
                "label": "JMD - Jamaican Dollar ($)",
                "value": "JMD"
            },
            {
                "label": "JPY - Japanese Yen (¥)",
                "value": "JPY"
            },
            {
                "label": "KRW - South Korean Won (₩)",
                "value": "KRW"
            },
            {
                "label": "LKR - Sri Lankan Rupee (Rs)",
                "value": "LKR"
            },
            {
                "label": "LTL - Lithuanian Litas (Lt)",
                "value": "LTL"
            },
            {
                "label": "MNT - Mongolian Tugrik (₮)",
                "value": "MNT"
            },
            {
                "label": "MVR - Maldivian Rufiyaa (Rf)",
                "value": "MVR"
            },
            {
                "label": "MXN - Mexican Peso ($)",
                "value": "MXN"
            },
            {
                "label": "MYR - Malaysian Ringgit (RM)",
                "value": "MYR"
            },
            {
                "label": "NOK - Norwegian Krone (kr)",
                "value": "NOK"
            },
            {
                "label": "NZD - New Zealand Dollar ($)",
                "value": "NZD"
            },
            {
                "label": "PAB - Panamanian Balboa (B/.)",
                "value": "PAB"
            },
            {
                "label": "PEN - Peruvian Nuevo Sol (S/.)",
                "value": "PEN"
            },
            {
                "label": "PHP - Philippine Peso (₱)",
                "value": "PHP"
            },
            {
                "label": "PKR - Pakistani Rupee (Rs)",
                "value": "PKR"
            },
            {
                "label": "PLN - Polish Zloty (zł)",
                "value": "PLN"
            },
            {
                "label": "RON - Romanian Leu (RON)",
                "value": "RON"
            },
            {
                "label": "RSD - Serbian Dinar (din)",
                "value": "RSD"
            },
            {
                "label": "RUB - Russian Ruble (₽)",
                "value": "RUB"
            },
            {
                "label": "SAR - Saudi Riyal (Rial)",
                "value": "SAR"
            },
            {
                "label": "SEK - Swedish Krona (kr)",
                "value": "SEK"
            },
            {
                "label": "SGD - Singapore Dollar ($)",
                "value": "SGD"
            },
            {
                "label": "THB - Thai Baht (฿)",
                "value": "THB"
            },
            {
                "label": "TRY - Turkish Lira (₺)",
                "value": "TRY"
            },
            {
                "label": "TWD - New Taiwan Dollar (NT$)",
                "value": "TWD"
            },
            {
                "label": "TZS - Tanzanian Shilling (TSh)",
                "value": "TZS"
            },
            {
                "label": "UAH - Ukrainian Hryvnia (грн.)",
                "value": "UAH"
            },
            {
                "label": "USD - US Dollar ($)",
                "value": "USD"
            },
            {
                "label": "UYU - Uruguayan Peso ($)",
                "value": "UYU"
            },
            {
                "label": "VEF - Venezuela Bolivar Fuerte (Bs)",
                "value": "VEF"
            },
            {
                "label": "VND - Vietnamese Dong (₫)",
                "value": "VND"
            },
            {
                "label": "YER - Yemeni Rial (Rial)",
                "value": "YER"
            },
            {
                "label": "ZAR - South African Rand (R)",
                "value": "ZAR"
            }
        ],
        "parameterControl": {
            "allowOverride": false
        },
        "integrations": {
            "ga": false
        }
    }
  ];
  }

  /*async getSchema(connector: string, connectorApiType: string, organizationId: string, accountId: string, config: any) {
    return [{
      'name': 'account',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'account',
      'column': '`account`',
      'label': 'Account ID',
      'description': 'The Bing Ads assigned identifier of an account.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': false
      }
    }, {
      'name': 'TimePeriod',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'TimePeriod',
      'column': 'DATE_FORMAT(`TimePeriod`, "%Y%m%d") as TimePeriod',
      'label': 'Date',
      'description': 'The time period of each report row.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'YEAR_MONTH_DAY', 'semanticGroup': 'DATETIME'}
    }, {
      'name': 'CampaignName',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'CampaignName',
      'column': '`CampaignName`',
      'label': 'Campaign Name',
      'description': 'The campaign name.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'AdGroupName',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'AdGroupName',
      'column': '`AdGroupName`',
      'label': 'Ad Group Name',
      'description': 'The ad group name.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'CurrencyCode',
      'tables': ['adgroups', 'keywords'],
      'requestColumn': 'CurrencyCode',
      'column': '`CurrencyCode`',
      'label': 'Currency Code (adgroups, keywords)',
      'description': 'The account currency type',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'AdDistribution',
      'tables': ['adgroups', 'keywords'],
      'requestColumn': 'AdDistribution',
      'column': '`AdDistribution`',
      'label': 'Ad Distribution (adgroups, keywords)',
      'description': 'The network where you want your ads to show.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'Impressions',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'Impressions',
      'column': '`Impressions`',
      'label': 'Impressions',
      'description': 'The number of times an ad has been displayed on search results pages. Without impressions there are no clicks or conversions.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'Clicks',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'Clicks',
      'column': '`Clicks`',
      'label': 'Clicks',
      'description': 'Clicks are what you pay for. Clicks typically include a customer clicking an ad on a search results page or on a website on the search network. Clicks can also come from other sources (for example, spiders, robots, and test servers). For more information, see Bing Ads click measurement: description of methodology.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'Spend',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'Spend',
      'column': '`Spend`',
      'label': 'Spend',
      'description': 'The cost per click (CPC) summed for each click.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'Revenue',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'Revenue',
      'column': '`Revenue`',
      'label': 'Revenue',
      'description': 'The revenue optionally reported by the advertiser as a result of conversions.  Available for accounts that are setup to use analytics with Bing Ads Universal Event Tracking. For more information, see the Track sales and other conversions help topic.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'AveragePosition',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'AveragePosition',
      'column': '`AveragePosition`',
      'label': 'Average Position',
      'description': 'The average position of the ad on a webpage.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'Conversions',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'Conversions',
      'column': '`Conversions`',
      'label': 'Conversions',
      'description': 'The number of conversions. A conversion is the completion of an action by a customer after viewing your ad. The action could be purchasing your product, registering for your webinar, joining an organization, or whatever you consider your goal and best measure of the ad\'s success.',
      'dataType': 'NUMBER',
      'live': true,
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'DeviceType',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'DeviceType',
      'column': '`DeviceType`',
      'label': 'Device Type',
      'description': 'The device name attribute of a device OS target bid. The type of device which showed ads. The possible values include Computer, Smartphone, Tablet, and Unknown.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'Language',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'Language',
      'column': '`Language`',
      'label': 'Language',
      'description': 'The language of the country the ad is served in.  For possible values, see the Language column of Ad Languages. The language display name will be provided in the report e.g. English.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'DeviceOS',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'DeviceOS',
      'column': '`DeviceOS`',
      'label': 'Device OS',
      'description': 'The operating system of the device reported in the DeviceType column. The possible values include Android, Blackberry, iOS, Other, Unknown, and Windows. If the operating system of the device cannot be determined or is not one of the operating systems that you can target, the value in this column will be Unknown.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'QualityScore',
      'tables': ['adgroups', 'keywords'],
      'requestColumn': 'QualityScore',
      'column': '`QualityScore`',
      'label': 'Quality Score (adgroups, keywords)',
      'description': 'The numeric score shows you how competitive your ads are in the marketplace by measuring how relevant your keywords and landing pages are to customers\' search terms. The quality score is calculated by Bing Ads using the ExpectedCtr, AdRelevance, and LandingPageExperience sub scores. If available, the quality score can range from a low of 1 to a high of 10. Quality score is based on the last rolling 30 days for the owned and operated search traffic. A quality score can be assigned without any impressions, in the case where a keyword bid did not win any auctions. Traffic for syndicated networks do not affect quality score. The value in the report will be "0" (zero) if the score was not computed. This can occur if there have been no impressions for the keyword for 30 days or more. Quality score is typically updated 14-18 hours after the UTC day ends. Keywords in all time zones will be assigned a quality score for the corresponding UTC day. If you run the report multiple times in a day, the quality score values could change from report to report based on when you run the report relative to when the scores are calculated. If you specify a time period that spans multiple days, the quality score is the current and most recently calculated score and will be reported as the same for each day in the time period. Use the Historical quality score to find out how quality score may have changed over time. Historical quality score is a daily snapshot of the rolling quality score. For more information on Historical quality score, see the HistoricalQualityScore column.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'ExpectedCtr',
      'tables': ['adgroups', 'keywords'],
      'requestColumn': 'ExpectedCtr',
      'column': '`ExpectedCtr`',
      'label': 'Expected CTR (adgroups, keywords)',
      'description': 'How well your keyword competes against other keywords targeting the same traffic. Ads that are relevant to searchers\' queries or other input are more likely to have a higher click-through rate. This metric tells you if a keyword is underperforming and causing a loss in impression share, so you can make keyword changes or remove ads altogether. A score of 3 is Above Average; a score of 2 is Average; and a score of 1 is considered Below Average. If you specify a time period that spans multiple days, the score will be the same for each day in the time period, and the value is the most recent calculated score. Data for this column is typically updated 14-18 hours after the UTC day ends.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'AdRelevance',
      'tables': ['adgroups', 'keywords'],
      'requestColumn': 'AdRelevance',
      'column': '`AdRelevance`',
      'label': 'Ad Relevance (adgroups, keywords)',
      'description': 'How closely related your ads is to the customer\'s search query or other input. It tells you how relevant your ad and landing page are to potential customers. A score of 3 is Above Average; a score of 2 is Average; and a score of 1 is considered Below Average.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'LandingPageExperience',
      'tables': ['adgroups', 'keywords'],
      'requestColumn': 'LandingPageExperience',
      'column': '`LandingPageExperience`',
      'label': 'Landing Page Experience (adgroups, keywords)',
      'description': 'An aggregate quality assessment of all landing pages on your site. The landing page experience score measures whether your landing page is likely to provide a good experience to customers who click your ad and land on your website. A score of 3 is Above Average; a score of 2 is Average; and a score of 1 is considered Below Average. If you specify a time period that spans multiple days, the score will be the same for each day in the time period, and the value is the most recent calculated score. Data for this column is typically updated 14-18 hours after the UTC day ends.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'HistoricalQualityScore',
      'tables': ['adgroups', 'keywords'],
      'requestColumn': 'HistoricalQualityScore',
      'column': '`HistoricalQualityScore`',
      'label': 'Historical Quality Score (adgroups, keywords)',
      'description': 'The historical quality score for each row is the value that was calculated for quality score on that date. Use The historical quality score to find out how the quality score may have changed over time. For example, if you specify a time period that spans three days, The historical quality score for day one will be the quality score calculated on day one, The historical quality score for day two will be the quality score calculated on day two, and so on. This score may vary from the score in the QualityScore column, which will be the same value for each day in the time period. You may include this column only with Daily aggregation.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'HistoricalExpectedCtr',
      'tables': ['adgroups', 'keywords'],
      'requestColumn': 'HistoricalExpectedCtr',
      'column': '`HistoricalExpectedCtr`',
      'label': 'Historical Expected CTR (adgroups, keywords)',
      'description': 'Historical average of expected click-through rate scores going back as far as 18 months from the current date. This score may vary from the score in the ExpectedCtr column, which is the current score and same value for each day in the time period. The score for each row is the score that was calculated for expected CTR on that date. For example, if you specify a time period that spans three days, the Historical expected CTR score for day one will be the expected CTR score calculated on day one, the Historical expected CTR score for day two will be the expected CTR score calculated on day two, and so on. You may include this column only with Daily aggregation.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'HistoricalAdRelevance',
      'tables': ['adgroups', 'keywords'],
      'requestColumn': 'HistoricalAdRelevance',
      'column': '`HistoricalAdRelevance`',
      'label': 'Historical Ad Relevance (adgroups, keywords)',
      'description': 'Historical average of ad relevance scores back as far as 18 months from the current date. This score may vary from the score in the AdRelevance column, which is the current score and same value for each day in the time period.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'HistoricalLandingPageExperience',
      'tables': ['adgroups', 'keywords'],
      'requestColumn': 'HistoricalLandingPageExperience',
      'column': '`HistoricalLandingPageExperience`',
      'label': 'Historical Landing Page Experience (adgroups, keywords)',
      'description': 'Historical average of landing page experience scores back as far as 18 months from the current date. This score may vary from the score in the LandingPageExperience column, which is the current score and same value for each day in the time period.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'PhoneCalls',
      'tables': ['adgroups'],
      'requestColumn': 'PhoneCalls',
      'column': '`PhoneCalls`',
      'label': 'Phone Calls (adgroups)',
      'description': 'The number of total calls to the tracked phone number that showed with your ad. The formula for calculating the phone calls is ManualCalls + ClickCalls.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'ManualCalls',
      'tables': ['adgroups'],
      'requestColumn': 'ManualCalls',
      'column': '`ManualCalls`',
      'label': 'Manual Calls (adgroups)',
      'description': 'The number of calls dialed manually from any device to the tracked phone number. This column is applicable solely for manual calls, and does not include clicks-to-call data.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'ClickCalls',
      'tables': ['adgroups'],
      'requestColumn': 'ClickCalls',
      'column': '`ClickCalls`',
      'label': 'Click Calls (adgroups)',
      'description': 'The number of phone calls initiated by clicks.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'Network',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'Network',
      'column': '`Network`',
      'label': 'Network',
      'description': 'The combined search advertising marketplace made up of Bing, AOL, Yahoo, and partner sites. Use this data to make the best decision on network selection for your ad groups. The possible values include AOL search, Audience, Bing and Yahoo! search, Content, and Syndicated search partners.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'TopVsOther',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'TopVsOther',
      'column': '`TopVsOther`',
      'label': 'Top VS Other',
      'description': 'The report will include a column that indicates whether the ad impression appeared in a top position or elsewhere. The possible values include AOL search - Top, AOL search - Other, Audience network, Bing and Yahoo! search - Top, Bing and Yahoo! search - Other, Syndicated search partners - Top, Syndicated search partners - Other, Content network, and Unknown.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'BidMatchType',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'BidMatchType',
      'column': '`BidMatchType`',
      'label': 'Bid Match Type',
      'description': 'The keyword bid match type. This can be different from the DeliveredMatchType column, for example if you bid on a broad match and the search term was an exact match. For more information, see Budget and Bid Strategies. The possible values are Broad, Exact, Phrase, and Unknown.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'DeliveredMatchType',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'DeliveredMatchType',
      'column': '`DeliveredMatchType`',
      'label': 'Delivered Match Type',
      'description': 'The match type used to deliver an ad. This can be different from the BidMatchType column, for example if you bid on a broad match and the search term was an exact match. For more information, see Budget and Bid Strategies. The possible values are Broad, Exact, Phrase, and Unknown.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'Assists',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'Assists',
      'column': '`Assists`',
      'label': 'Assists',
      'description': 'The number of conversions from other ads within the same account that were preceded by one or more clicks from this ad. An ad is considered to have assisted the conversion if it was clicked before the most recently clicked ad that was credited with the conversion. Additionally, the click corresponding to the assist must occur within the conversion period of the goal.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'AccountStatus',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'AccountStatus',
      'column': '`AccountStatus`',
      'label': 'Account Status',
      'description': 'The account status.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'CampaignStatus',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'CampaignStatus',
      'column': '`CampaignStatus`',
      'label': 'Campaign Status',
      'description': 'The campaign status.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'CustomerId',
      'tables': ['adgroups', 'search'],
      'requestColumn': 'CustomerId',
      'column': '`CustomerId`',
      'label': 'Customer ID (adgroups, search)',
      'description': 'The Bing Ads assigned identifier of a customer.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': false
      }
    }, {
      'name': 'CustomerName',
      'tables': ['adgroups', 'search'],
      'requestColumn': 'CustomerName',
      'column': '`CustomerName`',
      'label': 'Customer Name (adgroups, search)',
      'description': 'The customer name.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'ReturnOnAdSpend',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'ReturnOnAdSpend',
      'column': '`ReturnOnAdSpend`',
      'label': 'Return On Ad Spend (ROAS)',
      'description': 'The return on ad spend (ROAS). The formula for calculating the ROAS is (Revenue / Spend).',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'Ptr',
      'tables': ['adgroups'],
      'requestColumn': 'Ptr',
      'column': '`Ptr`',
      'label': 'Phone-through Rate (PTR) (adgroups)',
      'description': 'The phone-through rate (Ptr). The formula for calculating the Ptr is (PhoneCalls / PhoneImpressions) x 100.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'AverageCpp',
      'tables': ['adgroups'],
      'requestColumn': 'AverageCpp',
      'column': '`AverageCpp`',
      'label': 'Average CPP (adgroups)',
      'description': 'The average cost per phone call.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'PhoneImpressions',
      'tables': ['adgroups'],
      'requestColumn': 'PhoneImpressions',
      'column': '`PhoneImpressions`',
      'label': 'Phone Impressions (adgroups)',
      'description': 'The number of times your tracked number was shown on all devices.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'CampaignId',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'CampaignId',
      'column': '`CampaignId`',
      'label': 'Campaign ID',
      'description': 'The Bing Ads assigned identifier of a campaign.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'AdGroupId',
      'tables': ['adgroups', 'keywords', 'search'],
      'requestColumn': 'AdGroupId',
      'column': '`AdGroupId`',
      'label': 'Ad Group ID',
      'description': 'The Bing Ads assigned identifier of an ad group.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'Keyword',
      'tables': ['keywords', 'search'],
      'requestColumn': 'Keyword',
      'column': '`Keyword`',
      'label': 'Keyword (keywords, search)',
      'description': 'The keyword text.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'AdId',
      'tables': ['keywords', 'search'],
      'requestColumn': 'AdId',
      'column': '`AdId`',
      'label': 'Ad ID (keywords, search)',
      'description': 'The Bing Ads assigned identifier of an ad.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'AdType',
      'tables': ['keywords', 'search'],
      'requestColumn': 'AdType',
      'column': '`AdType`',
      'label': 'Ad Type (keywords, search)',
      'description': 'The ad type.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'CurrentMaxCpc',
      'tables': ['keywords'],
      'requestColumn': 'CurrentMaxCpc',
      'column': '`CurrentMaxCpc`',
      'label': 'Current Max CPC (keywords)',
      'description': 'The maximum cost per click bid that was in effect at the time the report was generated. It is not a moving historical bid throughout the report time period.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'DestinationUrl',
      'tables': ['keywords', 'search'],
      'requestColumn': 'DestinationUrl',
      'column': '`DestinationUrl`',
      'label': 'Destination URL (keywords, search)',
      'description': 'The destination URL attribute of the ad, keyword, or ad group criterion. If the destination URL contains dynamic text substitution parameters (for example, {param1}), the report will contain the URL after substitution occurs.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'QualityImpact',
      'tables': ['keywords'],
      'requestColumn': 'QualityImpact',
      'column': '`QualityImpact`',
      'label': 'Quality Impact (keywords)',
      'description': 'The numeric score that indicates the possible increase in the number of impressions that the keyword could receive if the corresponding QualityScore column would rise above underperforming:0 - Not available. Could be because the keyword is not underperforming.1 - Low impact. Improving the quality score could increase impressions by less than 100 additional impressions per day.2 - Medium impact. Improving the quality score could increase impressions by 100 to 500 additional impressions per day.3 - High impact. Improving the quality score could increase impressions by more than 500 additional impressions per day.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'AdGroupStatus',
      'tables': ['keywords', 'search'],
      'requestColumn': 'AdGroupStatus',
      'column': '`AdGroupStatus`',
      'label': 'Ad Group Status (keywords, search)',
      'description': 'The ad group status.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'KeywordStatus',
      'tables': ['keywords', 'search'],
      'requestColumn': 'KeywordStatus',
      'column': '`KeywordStatus`',
      'label': 'Keyword Status (keywords, search)',
      'description': 'The keyword status.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'FinalUrl',
      'tables': ['keywords'],
      'requestColumn': 'FinalUrl',
      'column': '`FinalUrl`',
      'label': 'Final URL (keywords)',
      'description': 'The Final URL of the keyword.  Only the first URL in the list is reported. If the URL contains dynamic text substitution parameters (for example, {param1}), the report will contain the URL before substitution.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'BidStrategyType',
      'tables': ['keywords'],
      'requestColumn': 'BidStrategyType',
      'column': '`BidStrategyType`',
      'label': 'Bid Strategy Type (keywords)',
      'description': 'The bid strategy type.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'MainlineBid',
      'tables': ['keywords'],
      'requestColumn': 'MainlineBid',
      'column': '`MainlineBid`',
      'label': 'Mainline Bid (keywords)',
      'description': 'Based on your campaign performance and marketplace dynamics, this estimate is the bid amount that Bing Ads calculates will place your ad at the top of search results.  These estimates are provided as a reference only. They are automatically generated by Bing Ads and are not a guarantee of ad position.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'FirstPageBid',
      'tables': ['keywords'],
      'requestColumn': 'FirstPageBid',
      'column': '`FirstPageBid`',
      'label': 'First Page Bid (keywords)',
      'description': 'Based on your campaign performance and marketplace dynamics, this estimate is the bid amount that Bing Ads calculates for your ad to be placed on the first page in the search results.  These estimates are provided as a reference only. They are automatically generated by Bing Ads and are not a guarantee of ad position.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'DestinationUrl_utm_source',
      'tables': ['keywords', 'search'],
      'requestColumn': 'DestinationUrl_utm_source',
      'column': '`DestinationUrl_utm_source`',
      'label': 'Destination URL UTM Source (keywords, search)',
      'description': 'Tracking parameter for source.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'DestinationUrl_utm_medium',
      'tables': ['keywords', 'search'],
      'requestColumn': 'DestinationUrl_utm_medium',
      'column': '`DestinationUrl_utm_medium`',
      'label': 'Destination URL UTM Medium (keywords, search)',
      'description': 'Tracking parameter for medium.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'DestinationUrl_utm_campaign',
      'tables': ['keywords', 'search'],
      'requestColumn': 'DestinationUrl_utm_campaign',
      'column': '`DestinationUrl_utm_campaign`',
      'label': 'Destination URL Utm Campaign (keywords, search)',
      'description': '',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'DestinationUrl_utm_term',
      'tables': ['keywords', 'search'],
      'requestColumn': 'DestinationUrl_utm_term',
      'column': '`DestinationUrl_utm_term`',
      'label': 'Destination URL Utm Term (keywords, search)',
      'description': '',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'DestinationUrl_utm_content',
      'tables': ['keywords', 'search'],
      'requestColumn': 'DestinationUrl_utm_content',
      'column': '`DestinationUrl_utm_content`',
      'label': 'Destination URL Utm Content (keywords, search)',
      'description': '',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'AdStatus',
      'tables': ['search'],
      'requestColumn': 'AdStatus',
      'column': '`AdStatus`',
      'label': 'Ad Status (search)',
      'description': 'The ad status.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'SearchQuery',
      'tables': ['search'],
      'requestColumn': 'SearchQuery',
      'column': '`SearchQuery`',
      'label': 'Search Query (search)',
      'description': 'The search term used by your potential audience.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'KeywordId',
      'tables': ['search'],
      'requestColumn': 'KeywordId',
      'column': '`KeywordId`',
      'label': 'Keyword ID (search)',
      'description': 'The Bing Ads assigned identifier of a keyword.',
      'dataType': 'NUMBER',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'NUMBER',
        'isReaggregatable': true
      }
    }, {
      'name': 'CampaignType',
      'tables': ['search'],
      'requestColumn': 'CampaignType',
      'column': '`CampaignType`',
      'label': 'Campaign Type (search)',
      'description': 'The campaign type.  Possible values include Audience, Dynamic search, Search & content, and Shopping.',
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'TEXT'}
    }, {
      'name': 'CPC',
      'tables': ['adgroups', 'keywords', 'search'],
      'label': 'Average Cost-per-Click (CPC)',
      'description': 'The average cost per click (CPC). The total cost of all clicks on an ad divided by the number of clicks. This is the average amount you\'re actually charged each time your ad is clicked. For example, if you paid a total of 48.35 for 300 clicks, your average CPC is 0.16. The formula for calculating the average CPC is (Spend /Clicks).',
      'dataType': 'NUMBER',
      'formula': 'SUM(Spend)/SUM(Clicks)',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'CURRENCY',
        'semanticType': 'CURRENCY_USD',
        'isReaggregatable': true
      }
    }, {
      'name': 'CTR',
      'tables': ['adgroups', 'keywords', 'search'],
      'label': 'Click-through Rate (CTR)',
      'description': 'The click-through rate (CTR) is the number of times an ad was clicked, divided by the number of times the ad was shown (impressions). For example, if your ads got 50 clicks given 2,348 impressions, your CTR is 2.13 (%). The formula for calculating CTR is (Clicks / Impressions) x 100.',
      'dataType': 'NUMBER',
      'formula': 'SUM(Clicks)/SUM(Impressions)',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'PERCENT',
        'isReaggregatable': true
      }
    }, {
      'name': 'ConversionRate',
      'tables': ['adgroups', 'keywords', 'search'],
      'label': 'Conversion Rate',
      'description': 'The conversion rate as a percentage. The number of conversions, divided by the total number of clicks. For example, if the ads in your campaign got 300 clicks and four conversions, the conversion rate is 1.33 (%). The formula for calculating the conversion rate is (Conversions / Clicks) x 100.',
      'dataType': 'NUMBER',
      'formula': 'SUM(Conversions)/SUM(Clicks)',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'NUMERIC',
        'semanticType': 'PERCENT',
        'isReaggregatable': true
      }
    }, {
      'name': 'CPM',
      'tables': ['adgroups', 'keywords', 'search'],
      'label': 'CPM',
      'description': 'Cost per 1,000 impressions.',
      'dataType': 'NUMBER',
      'formula': '1000*SUM(Spend)/SUM(Impressions)',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'CURRENCY',
        'semanticType': 'CURRENCY_USD',
        'isReaggregatable': true
      }
    }, {
      'name': 'CostPerConversion',
      'tables': ['adgroups', 'keywords', 'search'],
      'label': 'Cost Per Conversion',
      'description': 'The cost per conversion. The formula for calculating the cost per conversion is (Spend / Conversions). Only ads in campaigns that enable conversion tracking contribute to the conversion number, so unless all campaigns in the account enable conversion tracking, the number will not be accurate.',
      'dataType': 'NUMBER',
      'formula': 'SUM(Spend)/SUM(Conversions)',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'CURRENCY',
        'semanticType': 'CURRENCY_USD',
        'isReaggregatable': true
      }
    }, {
      'name': 'CostPerAssist',
      'tables': ['adgroups', 'keywords', 'search'],
      'label': 'Cost Per Assist',
      'description': 'The cost per assist. The formula for calculating the cost per assist is (Spend / Assists).',
      'dataType': 'NUMBER',
      'formula': 'SUM(Spend)/SUM(Assists)',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'CURRENCY',
        'semanticType': 'CURRENCY_USD',
        'isReaggregatable': true
      }
    }, {
      'name': 'RevenuePerConversion',
      'tables': ['adgroups', 'keywords', 'search'],
      'label': 'Revenue Per Conversion',
      'description': 'The revenue per conversion. The formula for calculating the revenue per conversion is (Revenue / Conversions).',
      'dataType': 'NUMBER',
      'formula': 'SUM(Revenue)/SUM(Conversions)',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'CURRENCY',
        'semanticType': 'CURRENCY_USD',
        'isReaggregatable': true
      }
    }, {
      'name': 'RevenuePerAssist',
      'tables': ['adgroups', 'keywords', 'search'],
      'label': 'Revenue Per Assist',
      'description': 'The revenue per assist. The formula for calculating the revenue per assist is (Revenue / Assists).',
      'dataType': 'NUMBER',
      'formula': 'SUM(Revenue)/SUM(Assists)',
      'semantics': {
        'conceptType': 'METRIC',
        'semanticGroup': 'CURRENCY',
        'semanticType': 'CURRENCY_USD',
        'isReaggregatable': true
      }
    }, {
      'name': 'Subscription',
      'label': 'PMA Subscription ID',
      'description': 'Used by Power My Analytics for billing and user-identification with our support staff.',
      'tables': ['adgroups', 'keywords', 'search'],
      'dataType': 'STRING'
    }, {
      'name': 'Trial',
      'label': 'PMA Trial Status',
      'description': 'Used by Power My Analytics to show trial as Active, Expired or number of days remaining.',
      'tables': ['adgroups', 'keywords', 'search'],
      'dataType': 'STRING'
    }, {
      'name': 'Payment',
      'label': 'PMA Payment URL',
      'description': 'Used by Power My Analytics to provide URL to activate your account, or to see the billing information.',
      'tables': ['adgroups', 'keywords', 'search'],
      'dataType': 'STRING'
    }, {
      'name': 'MinDate',
      'label': 'PMA Minimum Cached Data Date',
      'description': 'Used by Power My Analytics to indicate minimum cached data date.',
      'tables': ['adgroups', 'keywords', 'search'],
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'YEAR_MONTH_DAY', 'semanticGroup': 'DATETIME'}
    }, {
      'name': 'MaxDate',
      'label': 'PMA Maximum Cached Data Date',
      'description': 'Used by Power My Analytics to indicate maximum cached data date.',
      'tables': ['adgroups', 'keywords', 'search'],
      'dataType': 'STRING',
      'semantics': {'conceptType': 'DIMENSION', 'semanticType': 'YEAR_MONTH_DAY', 'semanticGroup': 'DATETIME'}
    }];

    // return request('connectors-' + connector.replace('_', '-') + '-schema?config=' + encodeURIComponent(JSON.stringify(config)));
  }
  */

  async getSchema(connector: string, connectorApiType: string, organizationId: string, accountId: string, config: any) {
    return [
      {
        "name": "cpc",
        "tables": [
          "insights"
        ],
        "label": "CPC (All) (insights)",
        "description": "The average cost for each click (all).",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(clicks)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        },
        "join": []
      },
      {
        "name": "cpm",
        "tables": [
          "insights"
        ],
        "label": "CPM (Cost per 1,000 Impressions) (insights)",
        "description": "The average cost for 1,000 impressions.",
        "dataType": "NUMBER",
        "formula": "1000 * SUM(spend)/SUM(impressions)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        },
        "join": []
      },
      {
        "name": "ctr",
        "tables": [
          "insights"
        ],
        "label": "CTR (All) (insights)",
        "description": "The percentage of times people saw your ad and performed a click (all).",
        "dataType": "NUMBER",
        "formula": "SUM(clicks)/SUM(impressions)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "PERCENT"
        },
        "join": []
      },
      {
        "name": "website_ctr_link_click",
        "tables": [
          "insights"
        ],
        "label": "CTR (Link Click-Through Rate) (insights)",
        "description": "The percentage of times people saw your ad and performed a link click.",
        "dataType": "NUMBER",
        "formula": "SUM(inline_link_clicks)/SUM(impressions)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "PERCENT"
        },
        "join": []
      },
      {
        "name": "frequency",
        "tables": [
          "insights"
        ],
        "label": "Frequency (insights)",
        "description": "The average number of times each person saw your ad.",
        "dataType": "NUMBER",
        "formula": "SUM(impressions)/SUM(reach)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        },
        "join": []
      },
      {
        "name": "conversions",
        "tables": [
          "insights"
        ],
        "label": "Conversions (insights)",
        "description": "Conversions = Online Conversions + Offline Conversions",
        "dataType": "NUMBER",
        "formula": "actions_onsite_conversion__flow_complete + actions_offsite_conversion__fb_pixel_lead",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        },
        "join": []
      },
      {
        "name": "results",
        "tables": [
          "insights"
        ],
        "label": "Results (insights)",
        "description": "Results is calculated depending on the objective",
        "dataType": "NUMBER",
        "formula": "CASE  WHEN objective = \"REACH\" THEN reach WHEN objective = \"BRAND_AWARENESS\" THEN impressions WHEN objective = \"PAGE_LIKES\" THEN actions_like WHEN objective = \"LINK_CLICKS\" THEN actions_link_click WHEN objective = \"LEAD_GENERATION\" THEN actions_lead WHEN objective = \"PRODUCT_CATALOG_SALES\" THEN 0 WHEN objective = \"VIDEO_VIEWS\" THEN actions_video_view WHEN objective = \"OFFER_CLAIMS\" THEN 0 WHEN objective = \"POST_ENGAGEMENT\" THEN inline_post_engagement WHEN objective = \"LOCAL_AWARENESS\" THEN 0 WHEN objective = \"CONVERSIONS\" THEN conversions WHEN objective = \"EVENT_RESPONSES\" THEN actions_rsvp WHEN objective = \"APP_INSTALLS\" THEN actions_mobile_app_install WHEN objective = \"MESSAGES\" THEN actions_onsite_conversion__messaging_conversation_started_7d WHEN objective = \"STORE_VISITS\" THEN 0 ELSE 0 END",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        },
        "join": []
      },
      {
        "name": "cost_per_result",
        "tables": [
          "insights"
        ],
        "label": "Cost per Result (insights)",
        "description": "Amount Spent / Results",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(results)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        },
        "join": []
      },
      {
        "name": "website_purchase_roas_offsite_conversion__fb_pixel_purchase",
        "tables": [
          "insights"
        ],
        "label": "Website Purchase ROAS (Return on Ad Spend) (insights)",
        "description": "The total return on ad spend (ROAS) from website purchases. This is based on the value of all conversions recorded by the Facebook pixel on your website and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(action_values_offsite_conversion__fb_pixel_purchase)/SUM(spend)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "join": []
      },
      {
        "name": "outbound_clicks_ctr_outbound_click",
        "tables": [
          "insights"
        ],
        "label": "Outbound CTR (Click-Through Rate) (insights)",
        "description": "The percentage of times people saw your ad and performed an outbound click.",
        "dataType": "NUMBER",
        "formula": "SUM(outbound_clicks_outbound_click)/SUM(impressions)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "PERCENT"
        },
        "join": []
      },
      {
        "name": "unique_outbound_clicks_ctr_outbound_click",
        "tables": [
          "insights"
        ],
        "label": "Unique Outbound CTR (Click-Through Rate) (insights)",
        "description": "The percentage of people who saw your ad and performed an outbound click.",
        "dataType": "NUMBER",
        "formula": "SUM(unique_outbound_clicks_outbound_click)/SUM(reach)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "PERCENT"
        },
        "join": []
      },
      {
        "name": "cpp",
        "tables": [
          "insights"
        ],
        "label": "Cost per 1,000 People Reached (insights)",
        "description": "The average cost to reach 1,000 people.",
        "dataType": "NUMBER",
        "formula": "1000 * SUM(spend)/SUM(reach)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        },
        "join": []
      },
      {
        "name": "account_currency",
        "requestColumn": "account_currency",
        "label": "Currency (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "Currency that is used by your ad account.",
        "join": []
      },
      {
        "name": "account_id",
        "requestColumn": "account_id",
        "label": "Account ID (adsets, insights)",
        "tables": [
          "adsets",
          "insights"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The ID number of your ad account, which groups your advertising activity. Your ad account includes your campaigns, ads and billing.",
        "join": [
          "ads",
          "creatives"
        ]
      },
      {
        "name": "account_name",
        "requestColumn": "account_name",
        "label": "Account Name (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The name of your ad account, which groups your advertising activity. Your ad account includes your campaigns, ads and billing.",
        "join": []
      },
      {
        "name": "action_attribution_windows",
        "requestColumn": "action_attribution_windows",
        "label": "Attribution Windows (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "Determines what is the attribution window for the actions (E.g. 28d_click means the API returns all actions that happened 28 days after someone clicked on the ad)",
        "join": []
      },
      {
        "name": "action_canvas_component_name",
        "requestColumn": "action_canvas_component_name",
        "label": "Instant Experience Component (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "View your data by each component in an Instant Experience. These values are estimated.",
        "join": []
      },
      {
        "name": "action_carousel_card_id",
        "requestColumn": "action_carousel_card_id",
        "label": "Carousel Card ID (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The unique identifier for a carousel card.",
        "join": []
      },
      {
        "name": "action_carousel_card_name",
        "requestColumn": "action_carousel_card_name",
        "label": "Carousel Card (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "View your data by each card in a carousel ad. These values are estimated.",
        "join": []
      },
      {
        "name": "action_destination",
        "requestColumn": "action_destination",
        "label": "Destination (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "View your data by the URL people went to after clicking on your ad. These values are estimated.",
        "join": []
      },
      {
        "name": "action_device",
        "requestColumn": "action_device",
        "label": "Conversion Device (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "View your data by the devices people were using when they took any actions as a result of your ads. These values are estimated.",
        "join": []
      },
      {
        "name": "action_reaction",
        "requestColumn": "action_reaction",
        "label": "Post Reactions (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The number of reactions on your ads. The reactions button on an ad allows people to share different reactions to its content: Like, Love, Haha, Wow, Sad or Angry.",
        "join": []
      },
      {
        "name": "action_target_id",
        "requestColumn": "action_target_id",
        "label": "Target ID (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "",
        "join": []
      },
      {
        "name": "action_type",
        "requestColumn": "action_type",
        "label": "Post Reaction Type (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "View your data by the reactions on your ads or boosted posts. The reactions button on an ad allows people to share different reactions on its content: Like, Love, Haha, Wow, Sad or Angry. These values are estimated.",
        "join": []
      },
      {
        "name": "action_values_add_payment_info",
        "requestColumn": "action_values_add_payment_info",
        "label": "Adds of Payment Info Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of adds of payment info tracked with the conversions objective.",
        "join": []
      },
      {
        "name": "action_values_add_to_cart",
        "requestColumn": "action_values_add_to_cart",
        "label": "Adds to Cart Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of adds to cart tracked with the conversions objective.",
        "join": []
      },
      {
        "name": "action_values_add_to_wishlist",
        "requestColumn": "action_values_add_to_wishlist",
        "label": "Adds to Wishlist Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of adds to wishlist tracked with the conversions objective.",
        "join": []
      },
      {
        "name": "action_values_complete_registration",
        "requestColumn": "action_values_complete_registration",
        "label": "Registrations Completed Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of registrations completed tracked with the conversions objective.",
        "join": []
      },
      {
        "name": "action_values_initiate_checkout",
        "requestColumn": "action_values_initiate_checkout",
        "label": "Checkouts Initiated Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of checkouts initiated tracked with the conversions objective.",
        "join": []
      },
      {
        "name": "action_values_lead",
        "requestColumn": "action_values_lead",
        "label": "Leads Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of leads tracked with the conversions objective.",
        "join": []
      },
      {
        "name": "action_values_offline_conversion__complete_registration",
        "requestColumn": "action_values_offline_conversion.complete_registration",
        "label": "Offline Registrations Completed Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value returned from complete registration (offline conversion) conversions. This is based on the value that you assigned when you set up the offline event.",
        "join": []
      },
      {
        "name": "action_values_offline_conversion__purchase",
        "requestColumn": "action_values_offline_conversion.purchase",
        "label": "Offline Purchases Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value returned from purchase (offline conversion) conversions. This is based on the value that you assigned when you set up the offline event.",
        "join": []
      },
      {
        "name": "action_values_offsite_conversion__fb_pixel_add_payment_info",
        "requestColumn": "action_values_offsite_conversion.fb_pixel_add_payment_info",
        "label": "Website Adds of Payment Info Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of website adds of payment info conversions.",
        "join": []
      },
      {
        "name": "action_values_offsite_conversion__fb_pixel_add_to_cart",
        "requestColumn": "action_values_offsite_conversion.fb_pixel_add_to_cart",
        "label": "Website Adds to Cart Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of website add to cart conversions.",
        "join": []
      },
      {
        "name": "action_values_offsite_conversion__fb_pixel_add_to_wishlist",
        "requestColumn": "action_values_offsite_conversion.fb_pixel_add_to_wishlist",
        "label": "Website Adds to Wishlist Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of all website add to wishlist conversions.",
        "join": []
      },
      {
        "name": "action_values_offsite_conversion__fb_pixel_complete_registration",
        "requestColumn": "action_values_offsite_conversion.fb_pixel_complete_registration",
        "label": "Website Registrations Completed Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The value of complete registration events tracked by the pixel on your website and attributed to your ads.",
        "join": []
      },
      {
        "name": "action_values_offsite_conversion__fb_pixel_initiate_checkout",
        "requestColumn": "action_values_offsite_conversion.fb_pixel_initiate_checkout",
        "label": "Website Checkouts Initiated Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of website checkout initiated conversions.",
        "join": []
      },
      {
        "name": "action_values_offsite_conversion__fb_pixel_lead",
        "requestColumn": "action_values_offsite_conversion.fb_pixel_lead",
        "label": "Website Leads Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of website leads conversions.",
        "join": []
      },
      {
        "name": "action_values_offsite_conversion__fb_pixel_purchase",
        "requestColumn": "action_values_offsite_conversion.fb_pixel_purchase",
        "label": "Website Purchases Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of website purchase conversions.",
        "join": []
      },
      {
        "name": "action_values_offsite_conversion__fb_pixel_search",
        "requestColumn": "action_values_offsite_conversion.fb_pixel_search",
        "label": "Website Searches Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of website searches conversions.",
        "join": []
      },
      {
        "name": "action_values_offsite_conversion__fb_pixel_view_content",
        "requestColumn": "action_values_offsite_conversion.fb_pixel_view_content",
        "label": "Website Content Views Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of website content views conversions.",
        "join": []
      },
      {
        "name": "action_values_omni_add_to_cart",
        "requestColumn": "action_values_omni_add_to_cart",
        "label": "Adds to Cart Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of adds to cart tracked with the conversions objective.",
        "join": []
      },
      {
        "name": "action_values_omni_complete_registration",
        "requestColumn": "action_values_omni_complete_registration",
        "label": "Registrations Completed Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of registrations completed tracked with the conversions objective.",
        "join": []
      },
      {
        "name": "action_values_omni_initiated_checkout",
        "requestColumn": "action_values_omni_initiated_checkout",
        "label": "Checkouts Initiated Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of checkouts initiated tracked with the conversions objective.",
        "join": []
      },
      {
        "name": "action_values_omni_purchase",
        "requestColumn": "action_values_omni_purchase",
        "label": "Purchases Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of purchases tracked with the conversions objective.",
        "join": []
      },
      {
        "name": "action_values_omni_search",
        "requestColumn": "action_values_omni_search",
        "label": "Searches Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of search conversions.",
        "join": []
      },
      {
        "name": "action_values_omni_spend_credits",
        "requestColumn": "action_values_omni_spend_credits",
        "label": "Credit Spends Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        },
        "description": "The total value of spend credits conversions.",
        "join": []
      },
      {
        "name": "action_values_omni_view_content",
        "requestColumn": "action_values_omni_view_content",
        "label": "Content Views Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of content views tracked with the conversions objective.",
        "join": []
      },
      {
        "name": "action_values_onsite_conversion__find_location",
        "requestColumn": "action_values_onsite_conversion.find_location",
        "label": "Find Location Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of find location conversions.",
        "join": []
      },
      {
        "name": "action_values_onsite_conversion__lead",
        "requestColumn": "action_values_onsite_conversion.lead",
        "label": "On-Facebook Leads Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of on-Facebook lead conversions.",
        "join": []
      },
      {
        "name": "action_values_onsite_conversion__view_content",
        "requestColumn": "action_values_onsite_conversion.view_content",
        "label": "On-Facebook View Content Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of content views within a Facebook-owned property (such as Pages or Messenger) and attributed to your ads.",
        "join": []
      },
      {
        "name": "action_values_search",
        "requestColumn": "action_values_search",
        "label": "Searches Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of search conversions.",
        "join": []
      },
      {
        "name": "action_video_sound",
        "requestColumn": "action_video_sound",
        "label": "Video Sound (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "View your data by whether sound was on or off for a video view. These values are estimated.",
        "join": []
      },
      {
        "name": "action_video_type",
        "requestColumn": "action_video_type",
        "label": "Video View Type (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "View your data by whether a video view was auto-play or click-to-play. These values are estimated.",
        "join": []
      },
      {
        "name": "actions_add_payment_info",
        "requestColumn": "actions_add_payment_info",
        "label": "Adds of Payment Info (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of add payment info events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "actions_add_to_wishlist",
        "requestColumn": "actions_add_to_wishlist",
        "label": "Adds to Wishlist (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of add to wishlist events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "actions_checkin",
        "requestColumn": "actions_checkin",
        "label": "Check-Ins (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of check-ins to your Facebook Page that are attributed to your ads. If your Page has a physical address associated with it, people can check in to your Page when they update their status in their Facebook News Feed or Timeline.",
        "join": []
      },
      {
        "name": "actions_comment",
        "requestColumn": "actions_comment",
        "label": "Post Comments (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of comments on your ads.",
        "join": []
      },
      {
        "name": "actions_complete_registration",
        "requestColumn": "actions_complete_registration",
        "label": "Registrations Completed (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of complete registration events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "actions_initiate_checkout",
        "requestColumn": "actions_initiate_checkout",
        "label": "Checkouts Initiated (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of initiate checkout events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "actions_landing_page_view",
        "requestColumn": "actions_landing_page_view",
        "label": "Landing Page Views (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of times a person clicked on an ad link and then successfully loaded the destination webpage or Instant Experience. To report on landing page views, you must have created a Facebook pixel.",
        "join": []
      },
      {
        "name": "actions_lead",
        "requestColumn": "actions_lead",
        "label": "Leads (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of leads attributed to your ads from Facebook-owned properties (including forms and Messenger) as well as off-Facebook leads tracked by one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "actions_like",
        "requestColumn": "actions_like",
        "label": "Page Likes (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of likes of your Facebook Page attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_link_click",
        "requestColumn": "actions_link_click",
        "label": "Link Clicks (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of clicks on links within the ad that led to destinations or experiences, on or off Facebook. For ads promoting Instagram profile views, link clicks include clicks on the ad header or comments that led to the advertiser's profile.",
        "join": []
      },
      {
        "name": "actions_mobile_app_install",
        "requestColumn": "actions_mobile_app_install",
        "label": "Mobile App Installs (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of installs of your mobile app that were recorded as app events and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_offline_conversion__add_to_cart",
        "requestColumn": "actions_offline_conversion.add_to_cart",
        "label": "Offline Adds to Cart (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of add to cart events that were recorded by your offline events data and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_offline_conversion__complete_registration",
        "requestColumn": "actions_offline_conversion.complete_registration",
        "label": "Offline Registrations Completed (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of complete registration events that were recorded by your offline events data and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_offline_conversion__lead",
        "requestColumn": "actions_offline_conversion.lead",
        "label": "Offline Leads (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of lead events that were recorded by your offline events data and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_offline_conversion__other",
        "requestColumn": "actions_offline_conversion.other",
        "label": "Offline Other Conversions (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of other events that were recorded by your offline events data and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_offline_conversion__purchase",
        "requestColumn": "actions_offline_conversion.purchase",
        "label": "Offline Purchases (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of purchase events that were recorded by your offline events data and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_offsite_conversion__fb_pixel_add_payment_info",
        "requestColumn": "actions_offsite_conversion.fb_pixel_add_payment_info",
        "label": "Website Adds of Payment Info (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of add payment info events tracked by the pixel on your website and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_offsite_conversion__fb_pixel_add_to_cart",
        "requestColumn": "actions_offsite_conversion.fb_pixel_add_to_cart",
        "label": "Website Adds to Cart (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of add to cart events tracked by the pixel on your website and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_offsite_conversion__fb_pixel_add_to_wishlist",
        "requestColumn": "actions_offsite_conversion.fb_pixel_add_to_wishlist",
        "label": "Website Adds to Wishlist (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of add to wishlist events tracked by the pixel on your website and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_offsite_conversion__fb_pixel_complete_registration",
        "requestColumn": "actions_offsite_conversion.fb_pixel_complete_registration",
        "label": "Website Registrations Completed (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of complete registration events tracked by the pixel on your website and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_offsite_conversion__fb_pixel_custom",
        "requestColumn": "actions_offsite_conversion.fb_pixel_custom",
        "label": "Custom Events (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of custom events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "actions_offsite_conversion__fb_pixel_initiate_checkout",
        "requestColumn": "actions_offsite_conversion.fb_pixel_initiate_checkout",
        "label": "Website Checkouts Initiated (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of initiate checkout events tracked by the pixel on your website and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_offsite_conversion__fb_pixel_lead",
        "requestColumn": "actions_offsite_conversion.fb_pixel_lead",
        "label": "Website Leads (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of lead events tracked by the pixel on your website and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_offsite_conversion__fb_pixel_purchase",
        "requestColumn": "actions_offsite_conversion.fb_pixel_purchase",
        "label": "Website Purchases (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of purchase events tracked by the pixel on your website and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_offsite_conversion__fb_pixel_search",
        "requestColumn": "actions_offsite_conversion.fb_pixel_search",
        "label": "Website Searches (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of search events tracked by the pixel on your website and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_offsite_conversion__fb_pixel_view_content",
        "requestColumn": "actions_offsite_conversion.fb_pixel_view_content",
        "label": "Website Content Views (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of view content events tracked by the pixel on your website and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_omni_achievement_unlocked",
        "requestColumn": "actions_omni_achievement_unlocked",
        "label": "Achievements Unlocked (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of unlock achievement events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "actions_omni_activate_app",
        "requestColumn": "actions_omni_activate_app",
        "label": "App Activations (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of times your app was activated attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "actions_omni_add_to_cart",
        "requestColumn": "actions_omni_add_to_cart",
        "label": "Adds to Cart (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of add to cart events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "actions_omni_app_install",
        "requestColumn": "actions_omni_app_install",
        "label": "App Installs (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of app installs that were recorded as app events and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_omni_complete_registration",
        "requestColumn": "actions_omni_complete_registration",
        "label": "Registrations Completed (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of complete registration events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "actions_omni_initiated_checkout",
        "requestColumn": "actions_omni_initiated_checkout",
        "label": "Checkouts Initiated (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of initiate checkout events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "actions_omni_level_achieved",
        "requestColumn": "actions_omni_level_achieved",
        "label": "Levels Achieved (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of achieve level events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "actions_omni_purchase",
        "requestColumn": "actions_omni_purchase",
        "label": "Purchases (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of purchase events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "actions_omni_rate",
        "requestColumn": "actions_omni_rate",
        "label": "Ratings Submitted (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "PERCENT"
        },
        "description": "The number of ratings submitted events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "actions_omni_search",
        "requestColumn": "actions_omni_search",
        "label": "Searches (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of search events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "actions_omni_spend_credits",
        "requestColumn": "actions_omni_spend_credits",
        "label": "Credit Spends (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of spend credits events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools. This does not refer to the total value of credits spent.",
        "join": []
      },
      {
        "name": "actions_omni_tutorial_completion",
        "requestColumn": "actions_omni_tutorial_completion",
        "label": "Tutorials Completed (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of completed tutorial events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "actions_omni_view_content",
        "requestColumn": "actions_omni_view_content",
        "label": "Content Views (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of view content events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "actions_onsite_conversion__add_to_cart",
        "requestColumn": "actions_onsite_conversion.add_to_cart",
        "label": "On-Facebook Add to Cart (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of add to cart actions within a Facebook-owned property (such as Pages or Messenger) and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_onsite_conversion__add_to_wishlist",
        "requestColumn": "actions_onsite_conversion.add_to_wishlist",
        "label": "On-Facebook Adds to Wishlist (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of times items were added to a wishlist within a Facebook-owned property and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_onsite_conversion__find_location",
        "requestColumn": "actions_onsite_conversion.find_location",
        "label": "Location Searches (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of find location events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "actions_onsite_conversion__flow_complete",
        "requestColumn": "actions_onsite_conversion.flow_complete",
        "label": "On-Facebook Workflow Completions (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of times a workflow was completed within a Facebook-owned property (such as Pages or Messenger) and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_onsite_conversion__lead",
        "requestColumn": "actions_onsite_conversion.lead",
        "label": "On-Facebook Leads (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of leads submitted on Facebook-owned property (including forms and Messenger) and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_onsite_conversion__lead_grouped",
        "requestColumn": "actions_onsite_conversion.lead_grouped",
        "label": "On-Facebook Leads Grouped (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of leads submitted on Facebook-owned property (including forms and Messenger) and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_onsite_conversion__messaging_block",
        "requestColumn": "actions_onsite_conversion.messaging_block",
        "label": "Blocked Messaging Connections (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of times that people blocked a messaging connection with your business, attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_onsite_conversion__messaging_conversation_started_7d",
        "requestColumn": "actions_onsite_conversion.messaging_conversation_started_7d",
        "label": "New Messaging Connections (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people your business added as messaging connections, attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_onsite_conversion__post_save",
        "requestColumn": "actions_onsite_conversion.post_save",
        "label": "Post Saves (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total number of times your ad has been saved.",
        "join": []
      },
      {
        "name": "actions_onsite_conversion__purchase",
        "requestColumn": "actions_onsite_conversion.purchase",
        "label": "On-Facebook Purchases (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of purchases made within a Facebook-owned property (such as Pages or Messenger) and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_onsite_conversion__submit_application",
        "requestColumn": "actions_onsite_conversion.submit_application",
        "label": "On-Facebook Applications Submitted (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of submit application events that occurred within a Facebook-owned property (such as Pages or Messenger) and are attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_onsite_conversion__view_content",
        "requestColumn": "actions_onsite_conversion.view_content",
        "label": "On-Facebook View Content (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of product views within a Facebook-owned property (such as Pages or Messenger) and attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_page_engagement",
        "requestColumn": "actions_page_engagement",
        "label": "Page Engagement (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total number of actions that people took on your Facebook Page and its posts, attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_photo_view",
        "requestColumn": "actions_photo_view",
        "label": "Photo Views (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of views of photos on your Page or posts that are attributed to your ads. Photo views are counted when people click on photos to view them.",
        "join": []
      },
      {
        "name": "actions_post",
        "requestColumn": "actions_post",
        "label": "Post Shares (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of shares of your ads. People can share your ads or posts on their own or friends' Timelines, in groups and on their own Pages.",
        "join": []
      },
      {
        "name": "actions_post_engagement",
        "requestColumn": "actions_post_engagement",
        "label": "Post Engagement (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total number of actions that people take involving your ads.",
        "join": []
      },
      {
        "name": "actions_post_reaction",
        "requestColumn": "actions_post_reaction",
        "label": "Post Reactions (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of reactions on your ads. The reactions button on an ad allows people to share different reactions to its content: Like, Love, Haha, Wow, Sad or Angry.",
        "join": []
      },
      {
        "name": "actions_purchase",
        "requestColumn": "actions_purchase",
        "label": "Purchases (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "DEPRECATED - DUPLICATE",
        "join": []
      },
      {
        "name": "actions_receive_offer",
        "requestColumn": "actions_receive_offer",
        "label": "Actions Receive Offer (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "",
        "join": []
      },
      {
        "name": "actions_rsvp",
        "requestColumn": "actions_rsvp",
        "label": "Event Responses (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people who responded Interested or Going to your Facebook event, attributed to your ads.",
        "join": []
      },
      {
        "name": "actions_search",
        "requestColumn": "actions_search",
        "label": "Searches (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of search events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "actions_video_view",
        "requestColumn": "actions_video_view",
        "label": "3-Second Video Plays (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of times your video played for at least 3 seconds, or for nearly its total length if it's shorter than 3 seconds. For each impression of a video, we'll count video views separately and exclude any time spent replaying the video.",
        "join": []
      },
      {
        "name": "actions_view_content",
        "requestColumn": "actions_view_content",
        "label": "Content Views (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of view content events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "ad_id",
        "requestColumn": "ad_id",
        "label": "Ad ID (ads, insights)",
        "tables": [
          "ads",
          "insights"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "Unique ID of the ad being viewed in reporting",
        "join": [
          "creatives"
        ]
      },
      {
        "name": "ad_name",
        "requestColumn": "ad_name",
        "label": "Ad Name (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The name of the ad you're viewing in reporting.",
        "join": []
      },
      {
        "name": "ad_status",
        "requestColumn": "ad_status",
        "label": "Ad Delivery (ads)",
        "tables": [
          "ads"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "This tells you if your ad is currently running.",
        "join": [
          "insights",
          "creatives"
        ]
      },
      {
        "name": "adset_id",
        "requestColumn": "adset_id",
        "label": "Ad Set ID (ads, adsets, insights)",
        "tables": [
          "ads",
          "adsets",
          "insights"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The unique ID of the ad set you're viewing in reporting. An ad set is a group of ads that share the same budget, schedule, delivery optimization and targeting. This column does not apply to campaigns, only ad sets and ads.",
        "join": [
          "creatives"
        ]
      },
      {
        "name": "adset_name",
        "requestColumn": "adset_name",
        "label": "Ad Set Name (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The name of the ad set you're viewing in reporting. An ad set is a group of ads that share the same budget, schedule, delivery optimization and targeting.",
        "join": []
      },
      {
        "name": "age",
        "requestColumn": "age",
        "label": "Age (Ad Set Settings) (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The age ranges used in targeting for your ad set. This column does not apply to campaigns or ads, only ad sets.",
        "join": []
      },
      {
        "name": "aggregation",
        "requestColumn": "aggregation",
        "label": "Aggregation (pixels_data)",
        "tables": [
          "pixels_data"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "E.g. browser_type, custom_data_field, device_os, device_type, event, host, people_reached, pii_keys, pii_lift, pixel_fire, event_detection_method, url, event_value_count, url_by_rule, event_total_counts, event_source, event_processing_results",
        "join": []
      },
      {
        "name": "applink_treatment",
        "requestColumn": "applink_treatment",
        "label": "Ad Applink Treatment (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "Used for Dynamic Ads. Specify what action should occur if a person clicks a link in the ad, but the business' app is not installed on their device. For example, open a webpage displaying the product, or open the app in an app store on the person's mobile device.",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "bid_amount",
        "requestColumn": "bid_amount",
        "label": "Bid (adsets)",
        "tables": [
          "adsets"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "CURRENCY_USD",
          "semanticGroup": "CURRENCY"
        },
        "description": "The bid value of your ad set.",
        "join": [
          "insights",
          "ads",
          "creatives"
        ]
      },
      {
        "name": "body",
        "requestColumn": "body",
        "label": "Body (Ad Settings) (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The text displayed in the body of your ad. This column does not apply to campaigns or ad sets, only ads.",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "budget_remaining",
        "requestColumn": "budget_remaining",
        "label": "Budget Remaining (adsets)",
        "tables": [
          "adsets"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "CURRENCY_USD",
          "semanticGroup": "CURRENCY"
        },
        "description": "",
        "join": [
          "insights",
          "ads",
          "creatives"
        ]
      },
      {
        "name": "buying_type",
        "requestColumn": "buying_type",
        "label": "Buying Type (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The method by which you pay for and target ads in your campaigns: through dynamic auction bidding, fixed-price bidding, or reach and frequency buying. This field is currently only visible at the campaign level. This column does not apply to ad sets or ads, only campaigns.",
        "join": []
      },
      {
        "name": "call_to_action_type",
        "requestColumn": "call_to_action_type",
        "label": "Ad Call to Action Type (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "Type of call to action button in your ad (E.g. OPEN_LINK, LIKE_PAGE, SHOP_NOW, PLAY_GAME, INSTALL_APP, USE_APP, CALL, CALL_ME, INSTALL_MOBILE_APP, USE_MOBILE_APP, MOBILE_DOWNLOAD, BOOK_TRAVEL, LISTEN_MUSIC, WATCH_VIDEO, LEARN_MORE, SIGN_UP, DOWNLOAD, WATCH_MORE, NO_BUTTON, VISIT_PAGES_FEED, APPLY_NOW, CONTACT, BUY_NOW, GET_OFFER, GET_OFFER_VIEW, BUY_TICKETS, UPDATE_APP, GET_DIRECTIONS, BUY, MESSAGE_PAGE, DONATE, SUBSCRIBE, SAY_THANKS, SELL_NOW, SHARE, DONATE_NOW, GET_QUOTE, CONTACT_US, ORDER_NOW, ADD_TO_CART, VIDEO_ANNOTATION, MOMENTS, RECORD_NOW, GET_SHOWTIMES, LISTEN_NOW, WOODHENGE_SUPPORT, SOTTO_SUBSCRIBE, EVENT_RSVP, WHATSAPP_MESSAGE, FOLLOW_NEWS_STORYLINE, SEE_MORE, FIND_A_GROUP, FIND_YOUR_GROUPS)",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "campaign_id",
        "requestColumn": "campaign_id",
        "label": "Campaign ID (adsets, insights)",
        "tables": [
          "adsets",
          "insights"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The unique ID number of the ad campaign you're viewing in reporting. Your campaign contains ad sets and ads.",
        "join": [
          "ads",
          "creatives"
        ]
      },
      {
        "name": "campaign_name",
        "requestColumn": "campaign_name",
        "label": "Campaign Name (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The name of the ad campaign you're viewing in reporting. Your campaign contains ad sets and ads.",
        "join": []
      },
      {
        "name": "canvas_avg_view_percent",
        "requestColumn": "canvas_avg_view_percent",
        "label": "Instant Experience View Percentage (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The average percentage of the Instant Experience that people saw. An Instant Experience is a screen that opens after someone interacts with your ad on a mobile device. It may include a series of interactive or multimedia components, including video, images product catalog and more.",
        "join": []
      },
      {
        "name": "canvas_avg_view_time",
        "requestColumn": "canvas_avg_view_time",
        "label": "Instant Experience View Time (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The average total time, in seconds, that people spent viewing an Instant Experience. An Instant Experience is a screen that opens after someone interacts with your ad on a mobile device. It may include a series of interactive or multimedia components, including video, images product catalog and more.",
        "join": []
      },
      {
        "name": "child_attachments",
        "requestColumn": "child_attachments",
        "label": "Child Attachments (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "clicks",
        "requestColumn": "clicks",
        "label": "Clicks (All) (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of clicks on your ads.",
        "join": []
      },
      {
        "name": "configured_status",
        "requestColumn": "configured_status",
        "label": "Configured Status (adsets)",
        "tables": [
          "adsets"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "",
        "join": [
          "insights",
          "ads",
          "creatives"
        ]
      },
      {
        "name": "conversion_values_contact_total",
        "requestColumn": "conversion_values_contact_total",
        "label": "Contact Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of contact conversions.",
        "join": []
      },
      {
        "name": "conversion_values_contact_website",
        "requestColumn": "conversion_values_contact_website",
        "label": "Website Contact Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of contact conversions that occurred on your website.",
        "join": []
      },
      {
        "name": "conversion_values_find_location_total",
        "requestColumn": "conversion_values_find_location_total",
        "label": "Find Location Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of find location conversions.",
        "join": []
      },
      {
        "name": "conversion_values_start_trial_mobile_app",
        "requestColumn": "conversion_values_start_trial_mobile_app",
        "label": "Mobile App Start Trial Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of start trial conversions that occurred on your mobile app.",
        "join": []
      },
      {
        "name": "conversion_values_start_trial_total",
        "requestColumn": "conversion_values_start_trial_total",
        "label": "Start Trial Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of start trial conversions.",
        "join": []
      },
      {
        "name": "conversion_values_submit_application_total",
        "requestColumn": "conversion_values_submit_application_total",
        "label": "Submit Application Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of applications submitted tracked with the conversions objective.",
        "join": []
      },
      {
        "name": "conversion_values_submit_application_website",
        "requestColumn": "conversion_values_submit_application_website",
        "label": "Website Submit Application Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of submit application conversions that occurred on your website.",
        "join": []
      },
      {
        "name": "conversion_values_subscribe_mobile_app",
        "requestColumn": "conversion_values_subscribe_mobile_app",
        "label": "Mobile App Subscribe Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of subscribe conversions on your mobile app.",
        "join": []
      },
      {
        "name": "conversion_values_subscribe_total",
        "requestColumn": "conversion_values_subscribe_total",
        "label": "Subscribe Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of subscribe conversions.",
        "join": []
      },
      {
        "name": "conversion_values_subscribe_website",
        "requestColumn": "conversion_values_subscribe_website",
        "label": "Website Subscribe Conversion Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total value of subscribe conversions that occurred on your website.",
        "join": []
      },
      {
        "name": "conversions_contact_total",
        "requestColumn": "conversions_contact_total",
        "label": "Contacts (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of contact events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "conversions_contact_website",
        "requestColumn": "conversions_contact_website",
        "label": "Website Contacts (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of contact events that occurred on your website and are attributed to your ads, based on information received from your Facebook pixel.",
        "join": []
      },
      {
        "name": "conversions_donate_mobile_app",
        "requestColumn": "conversions_donate_mobile_app",
        "label": "Mobile App Donations (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of donate events that occurred on your mobile app and are attributed to your ads, based on information received from your Facebook SDK.",
        "join": []
      },
      {
        "name": "conversions_donate_total",
        "requestColumn": "conversions_donate_total",
        "label": "Donations (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of donate events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "conversions_donate_website",
        "requestColumn": "conversions_donate_website",
        "label": "Website Donations (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of donate events that occurred on your website and are attributed to your ads, based on information received from your Facebook pixel.",
        "join": []
      },
      {
        "name": "conversions_find_location_mobile_app",
        "requestColumn": "conversions_find_location_mobile_app",
        "label": "Mobile App Location Searches (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of find location events that occurred on your mobile app and are attributed to your ads, based on information received from your Facebook SDK.",
        "join": []
      },
      {
        "name": "conversions_find_location_other",
        "requestColumn": "conversions_find_location_other",
        "label": "Conversions Find Location Other (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "",
        "join": []
      },
      {
        "name": "conversions_find_location_total",
        "requestColumn": "conversions_find_location_total",
        "label": "Location Searches (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of find location events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "conversions_find_location_website",
        "requestColumn": "conversions_find_location_website",
        "label": "Website Location Searches (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of find location events that occurred on your website and are attributed to your ads, based on information received from your Facebook pixel.",
        "join": []
      },
      {
        "name": "conversions_schedule_mobile_app",
        "requestColumn": "conversions_schedule_mobile_app",
        "label": "Mobile App Appointments Scheduled (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of schedule events that occurred on your mobile app and are attributed to your ads, based on information received from your Facebook SDK.",
        "join": []
      },
      {
        "name": "conversions_schedule_total",
        "requestColumn": "conversions_schedule_total",
        "label": "Appointments Scheduled (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of schedule events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "conversions_schedule_website",
        "requestColumn": "conversions_schedule_website",
        "label": "Website Appointments Scheduled (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of schedule events that occurred on your website and are attributed to your ads, based on information received from your Facebook pixel.",
        "join": []
      },
      {
        "name": "conversions_start_trial_mobile_app",
        "requestColumn": "conversions_start_trial_mobile_app",
        "label": "Mobile App Trials Started (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of start trial events that occurred on your mobile app and are attributed to your ads, based on information received from your Facebook SDK.",
        "join": []
      },
      {
        "name": "conversions_start_trial_total",
        "requestColumn": "conversions_start_trial_total",
        "label": "Trials Started (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of start trial events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "conversions_start_trial_website",
        "requestColumn": "conversions_start_trial_website",
        "label": "Website Trials Started (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of start trial events that occurred on your website and are attributed to your ads, based on information received from your Facebook pixel.",
        "join": []
      },
      {
        "name": "conversions_submit_application_mobile_app",
        "requestColumn": "conversions_submit_application_mobile_app",
        "label": "Mobile App Applications Submitted (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of submit application events that occurred on your mobile app and are attributed to your ads, based on information received from your Facebook SDK.",
        "join": []
      },
      {
        "name": "conversions_submit_application_offline",
        "requestColumn": "conversions_submit_application_offline",
        "label": "Offline Applications Submitted (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of submit application events that occurred offline and are attributed to your ads, based on information received from your offline event set.",
        "join": []
      },
      {
        "name": "conversions_submit_application_total",
        "requestColumn": "conversions_submit_application_total",
        "label": "Applications Submitted (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of submit application events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "conversions_submit_application_website",
        "requestColumn": "conversions_submit_application_website",
        "label": "Website Applications Submitted (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of submit application events that occurred on your website and are attributed to your ads, based on information received from your Facebook pixel.",
        "join": []
      },
      {
        "name": "conversions_subscribe_mobile_app",
        "requestColumn": "conversions_subscribe_mobile_app",
        "label": "Mobile App Subscriptions (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of subscribe events that occurred on your mobile app and are attributed to your ads, based on information received from your Facebook SDK.",
        "join": []
      },
      {
        "name": "conversions_subscribe_total",
        "requestColumn": "conversions_subscribe_total",
        "label": "Subscriptions (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of subscribe events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "conversions_subscribe_website",
        "requestColumn": "conversions_subscribe_website",
        "label": "Website Subscriptions (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of subscribe events that occurred on your website and are attributed to your ads, based on information received from your Facebook pixel.",
        "join": []
      },
      {
        "name": "cost_per_action_type_add_payment_info",
        "tables": [
          "insights"
        ],
        "label": "Cost per Adds of Payment Info (insights)",
        "description": "Cost per The number of add payment info events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_add_payment_info)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_add_to_cart",
        "requestColumn": "cost_per_action_type_add_to_cart",
        "label": "Cost per Add to Cart (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        },
        "description": "The average cost of each add to cart.",
        "join": []
      },
      {
        "name": "cost_per_action_type_add_to_wishlist",
        "tables": [
          "insights"
        ],
        "label": "Cost per Adds to Wishlist (insights)",
        "description": "Cost per The number of add to wishlist events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_add_to_wishlist)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_complete_registration",
        "tables": [
          "insights"
        ],
        "label": "Cost per Registrations Completed (insights)",
        "description": "Cost per The number of complete registration events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_complete_registration)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_initiate_checkout",
        "tables": [
          "insights"
        ],
        "label": "Cost per Checkouts Initiated (insights)",
        "description": "Cost per The number of initiate checkout events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_initiate_checkout)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_landing_page_view",
        "tables": [
          "insights"
        ],
        "label": "Cost per Landing Page Views (insights)",
        "description": "Cost per The number of times a person clicked on an ad link and then successfully loaded the destination webpage or Instant Experience. To report on landing page views, you must have created a Facebook pixel.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_landing_page_view)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_lead",
        "tables": [
          "insights"
        ],
        "label": "Cost per Leads (insights)",
        "description": "Cost per The number of leads attributed to your ads from Facebook-owned properties (including forms and Messenger) as well as off-Facebook leads tracked by one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_lead)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_like",
        "tables": [
          "insights"
        ],
        "label": "Cost per Page Likes (insights)",
        "description": "Cost per The number of likes of your Facebook Page attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_like)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_link_click",
        "tables": [
          "insights"
        ],
        "label": "Cost per Link Clicks (insights)",
        "description": "Cost per The number of clicks on links within the ad that led to destinations or experiences, on or off Facebook. For ads promoting Instagram profile views, link clicks include clicks on the ad header or comments that led to the advertiser's profile.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_link_click)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_offline_conversion__other",
        "tables": [
          "insights"
        ],
        "label": "Cost per Offline Other Conversions (insights)",
        "description": "Cost per The number of other events that were recorded by your offline events data and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_offline_conversion__other)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_offsite_conversion__fb_pixel_custom",
        "tables": [
          "insights"
        ],
        "label": "Cost per Custom Events (insights)",
        "description": "Cost per The number of custom events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_offsite_conversion__fb_pixel_custom)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_omni_achievement_unlocked",
        "tables": [
          "insights"
        ],
        "label": "Cost per Achievements Unlocked (insights)",
        "description": "Cost per The number of unlock achievement events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_omni_achievement_unlocked)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_omni_activate_app",
        "tables": [
          "insights"
        ],
        "label": "Cost per App Activations (insights)",
        "description": "Cost per The number of times your app was activated attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_omni_activate_app)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_omni_add_to_cart",
        "tables": [
          "insights"
        ],
        "label": "Cost per Adds to Cart (insights)",
        "description": "Cost per The number of add to cart events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_omni_add_to_cart)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_omni_app_install",
        "tables": [
          "insights"
        ],
        "label": "Cost per App Installs (insights)",
        "description": "Cost per The number of app installs that were recorded as app events and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_omni_app_install)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_omni_complete_registration",
        "tables": [
          "insights"
        ],
        "label": "Cost per Registrations Completed (insights)",
        "description": "Cost per The number of complete registration events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_omni_complete_registration)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_omni_initiated_checkout",
        "tables": [
          "insights"
        ],
        "label": "Cost per Checkouts Initiated (insights)",
        "description": "Cost per The number of initiate checkout events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_omni_initiated_checkout)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_omni_level_achieved",
        "tables": [
          "insights"
        ],
        "label": "Cost per Levels Achieved (insights)",
        "description": "Cost per The number of achieve level events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_omni_level_achieved)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_omni_purchase",
        "tables": [
          "insights"
        ],
        "label": "Cost per Purchases (insights)",
        "description": "Cost per The number of purchase events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_omni_purchase)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_omni_rate",
        "tables": [
          "insights"
        ],
        "label": "Cost per Ratings Submitted (insights)",
        "description": "Cost per The number of ratings submitted events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_omni_rate)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_omni_search",
        "tables": [
          "insights"
        ],
        "label": "Cost per Searches (insights)",
        "description": "Cost per The number of search events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_omni_search)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_omni_spend_credits",
        "tables": [
          "insights"
        ],
        "label": "Cost per Credit Spends (insights)",
        "description": "Cost per The number of spend credits events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools. This does not refer to the total value of credits spent.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_omni_spend_credits)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_omni_tutorial_completion",
        "tables": [
          "insights"
        ],
        "label": "Cost per Tutorials Completed (insights)",
        "description": "Cost per The number of completed tutorial events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_omni_tutorial_completion)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_omni_view_content",
        "tables": [
          "insights"
        ],
        "label": "Cost per Content Views (insights)",
        "description": "Cost per The number of view content events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_omni_view_content)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_onsite_conversion__add_to_wishlist",
        "tables": [
          "insights"
        ],
        "label": "Cost per On-Facebook Adds to Wishlist (insights)",
        "description": "Cost per The number of times items were added to a wishlist within a Facebook-owned property and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_onsite_conversion__add_to_wishlist)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_onsite_conversion__find_location",
        "tables": [
          "insights"
        ],
        "label": "Cost per Location Searches (insights)",
        "description": "Cost per The number of find location events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_onsite_conversion__find_location)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_onsite_conversion__flow_complete",
        "tables": [
          "insights"
        ],
        "label": "Cost per On-Facebook Workflow Completions (insights)",
        "description": "Cost per The number of times a workflow was completed within a Facebook-owned property (such as Pages or Messenger) and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_onsite_conversion__flow_complete)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_onsite_conversion__lead",
        "tables": [
          "insights"
        ],
        "label": "Cost per On-Facebook Leads (insights)",
        "description": "Cost per The number of leads submitted on Facebook-owned property (including forms and Messenger) and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_onsite_conversion__lead)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_onsite_conversion__messaging_block",
        "tables": [
          "insights"
        ],
        "label": "Cost per Blocked Messaging Connections (insights)",
        "description": "Cost per The number of times that people blocked a messaging connection with your business, attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_onsite_conversion__messaging_block)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_onsite_conversion__post_save",
        "tables": [
          "insights"
        ],
        "label": "Cost per Post Saves (insights)",
        "description": "Cost per The total number of times your ad has been saved.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_onsite_conversion__post_save)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_onsite_conversion__submit_application",
        "tables": [
          "insights"
        ],
        "label": "Cost per On-Facebook Applications Submitted (insights)",
        "description": "Cost per The number of submit application events that occurred within a Facebook-owned property (such as Pages or Messenger) and are attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_onsite_conversion__submit_application)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_page_engagement",
        "tables": [
          "insights"
        ],
        "label": "Cost per Page Engagement (insights)",
        "description": "Cost per The total number of actions that people took on your Facebook Page and its posts, attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_page_engagement)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_post_engagement",
        "tables": [
          "insights"
        ],
        "label": "Cost per Post Engagement (insights)",
        "description": "Cost per The total number of actions that people take involving your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_post_engagement)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_purchase",
        "tables": [
          "insights"
        ],
        "label": "Cost per Purchases (insights)",
        "description": "Cost per DEPRECATED - DUPLICATE",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_purchase)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_rsvp",
        "tables": [
          "insights"
        ],
        "label": "Cost per Event Responses (insights)",
        "description": "Cost per The number of people who responded Interested or Going to your Facebook event, attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_rsvp)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_search",
        "tables": [
          "insights"
        ],
        "label": "Cost per Searches (insights)",
        "description": "Cost per The number of search events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_search)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_video_view",
        "tables": [
          "insights"
        ],
        "label": "Cost per 3-Second Video Plays (insights)",
        "description": "Cost per The number of times your video played for at least 3 seconds, or for nearly its total length if it's shorter than 3 seconds. For each impression of a video, we'll count video views separately and exclude any time spent replaying the video.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_video_view)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_view_content",
        "tables": [
          "insights"
        ],
        "label": "Cost per Content Views (insights)",
        "description": "Cost per The number of view content events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_view_content)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_estimated_ad_recallers",
        "tables": [
          "insights"
        ],
        "label": "Cost per Estimated Ad Recall Lift (People) (insights)",
        "description": "Cost per An estimate of the number of additional people who may remember seeing your ads, if asked, within 2 days. This metric is only available for assets in the Brand awareness, Post engagement and Video views Objectives.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(estimated_ad_recallers)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_outbound_click_outbound_click",
        "tables": [
          "insights"
        ],
        "label": "Cost per Outbound Clicks (insights)",
        "description": "Cost per The number of clicks on links that take people off Facebook-owned properties.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(outbound_clicks_outbound_click)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_thruplay_video_view",
        "tables": [
          "insights"
        ],
        "label": "Cost per ThruPlays (insights)",
        "description": "Cost per The number of times your video was played to completion, or for at least 15 seconds.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(video_thruplay_watched_actions_video_view)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_add_payment_info",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Adds of Payment Info (insights)",
        "description": "Cost per The estimated number of people who submitted payment info.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_add_payment_info)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_add_to_wishlist",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Adds to Wishlist (insights)",
        "description": "Cost per The estimated number of people who added items to their wishlist.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_add_to_wishlist)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_landing_page_view",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Landing Page Views (insights)",
        "description": "Cost per The number of people who caused a landing page view.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_landing_page_view)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_lead",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Leads (insights)",
        "description": "Cost per The number of people with leads attributed to your ads from Facebook-owned properties (including forms and Messenger) as well as off-Facebook leads tracked by one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_lead)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_like",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Page Likes (insights)",
        "description": "Cost per The number of people with likes of your Facebook Page attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_like)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_link_click",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Link Clicks (insights)",
        "description": "Cost per The number of people who performed a link click.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_link_click)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_offline_conversion__other",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Offline Other Conversions (insights)",
        "description": "Cost per The number of people with other events that were recorded by your offline events data and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_offline_conversion__other)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_omni_achievement_unlocked",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Achievements Unlocked (insights)",
        "description": "Cost per The estimated number of people who unlocked achievements.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_omni_achievement_unlocked)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_omni_activate_app",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique App Activations (insights)",
        "description": "Cost per The estimated number of people who performed app activations.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_omni_activate_app)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_omni_add_to_cart",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Adds to Cart (insights)",
        "description": "Cost per The estimated number of people who added items to their cart.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_omni_add_to_cart)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_omni_app_install",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique App Installs (insights)",
        "description": "Cost per The number of unique people who took this action attributed to your ads (estimated)",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_omni_app_install)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_omni_complete_registration",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Registrations Completed (insights)",
        "description": "Cost per The estimated number of people who registered.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_omni_complete_registration)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_omni_initiated_checkout",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Checkouts Initiated (insights)",
        "description": "Cost per The estimated number of people who initiated checkouts.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_omni_initiated_checkout)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_omni_level_achieved",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Levels Completed (insights)",
        "description": "Cost per The estimated number of people who achieved levels.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_omni_level_achieved)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_omni_purchase",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Purchases (insights)",
        "description": "Cost per The estimated number of people who completed at least one purchase.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_omni_purchase)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_omni_rate",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Ratings Submitted (insights)",
        "description": "Cost per The estimated number of people who submitted ratings.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_omni_rate)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_omni_search",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Searches (insights)",
        "description": "Cost per The estimated number of people who searched.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_omni_search)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_omni_spend_credits",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Credit Spends (insights)",
        "description": "Cost per The estimated number of people who spent credits.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_omni_spend_credits)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_omni_tutorial_completion",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Tutorials Completed (insights)",
        "description": "Cost per The estimated number of people who completed tutorials.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_omni_tutorial_completion)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_omni_view_content",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Content Views (insights)",
        "description": "Cost per The estimated number of people who viewed content.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_omni_view_content)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_onsite_conversion__add_to_wishlist",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique On-Facebook Adds to Wishlist (insights)",
        "description": "Cost per The number of people with items added to a wishlist within a Facebook-owned property and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_onsite_conversion__add_to_wishlist)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_onsite_conversion__find_location",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Location Searches (insights)",
        "description": "Cost per The number of users with find location events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_onsite_conversion__find_location)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_onsite_conversion__flow_complete",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique On-Facebook Workflow Completions (insights)",
        "description": "Cost per The number of people who completed a workflow within a Facebook-owned property (such as Pages or Messenger) and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_onsite_conversion__flow_complete)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_onsite_conversion__lead",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique On-Facebook Leads (insights)",
        "description": "Cost per The number of people with leads submitted on Facebook-owned property (including forms and Messenger) and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_onsite_conversion__lead)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_onsite_conversion__messaging_block",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Blocked Messaging Connections (insights)",
        "description": "Cost per The number of people that blocked a messaging connection with your business, attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_onsite_conversion__messaging_block)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_onsite_conversion__post_save",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique On-Facebook Post Saves (insights)",
        "description": "Cost per DEPRECATED",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_onsite_conversion__post_save)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_page_engagement",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Page Engagement (insights)",
        "description": "Cost per The number of people who took action on your Facebook Page and its posts, attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_page_engagement)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_post_engagement",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Post Engagement (insights)",
        "description": "Cost per The total number of people who took actions involving your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_post_engagement)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_rsvp",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Event Responses (insights)",
        "description": "Cost per The number of people who responded Interested or Going to your Facebook event, attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_rsvp)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_video_view",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique 3-Second Continuous Video Plays (insights)",
        "description": "Cost per The number of unique people who took this action attributed to your ads (estimated)",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_video_view)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_click",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Clicks (All) (insights)",
        "description": "Cost per The number of people who performed a click (all).",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_clicks)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_outbound_click_outbound_click",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Outbound Clicks (insights)",
        "description": "Cost per The number of people who performed an outbound click.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_outbound_clicks_outbound_click)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "country",
        "requestColumn": "country",
        "label": "Country (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "COUNTRY"
        },
        "description": "Dimension that lists countries.",
        "join": []
      },
      {
        "name": "created_time",
        "requestColumn": "created_time",
        "label": "Created Time (adsets)",
        "tables": [
          "adsets"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "YEAR_MONTH_DAY_HOUR",
          "semanticGroup": "DATETIME"
        },
        "description": "",
        "join": [
          "insights",
          "ads",
          "creatives"
        ]
      },
      {
        "name": "creation_time",
        "requestColumn": "creation_time",
        "label": "Date Created (pixels_list)",
        "tables": [
          "pixels_list"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "YEAR_MONTH_DAY_HOUR",
          "semanticGroup": "DATETIME"
        },
        "description": "The date when the campaign, ad set or ad was newly created.",
        "join": []
      },
      {
        "name": "creative_id",
        "requestColumn": "creative_id",
        "label": "Creative ID (ads, creatives)",
        "tables": [
          "ads",
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The unique ID of the ad you're viewing in reporting. This column does not apply to campaigns or ad sets, only ads.",
        "join": [
          "insights"
        ]
      },
      {
        "name": "creator_id",
        "requestColumn": "creator_id",
        "label": "Creator ID (pixels_list)",
        "tables": [
          "pixels_list"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "Unique identifier for a creator",
        "join": []
      },
      {
        "name": "creator_name",
        "requestColumn": "creator_name",
        "label": "Page Name (pixels_list)",
        "tables": [
          "pixels_list"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The Facebook Page associated with the business your ad is promoting. This column does not apply to campaigns or ad sets, only ads.",
        "join": []
      },
      {
        "name": "custom",
        "requestColumn": "custom",
        "label": "Custom (insights, pixels_data)",
        "tables": [
          "insights",
          "pixels_data"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "",
        "join": []
      },
      {
        "name": "daily_budget",
        "requestColumn": "daily_budget",
        "label": "Daily Budget (adsets)",
        "tables": [
          "adsets"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "CURRENCY_USD",
          "semanticGroup": "CURRENCY"
        },
        "description": "",
        "join": [
          "insights",
          "ads",
          "creatives"
        ]
      },
      {
        "name": "daily_min_spend_target",
        "requestColumn": "daily_min_spend_target",
        "label": "Daily Min Spend Target (adsets)",
        "tables": [
          "adsets"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        },
        "description": "",
        "join": [
          "insights",
          "ads",
          "creatives"
        ]
      },
      {
        "name": "daily_spend_cap",
        "requestColumn": "daily_spend_cap",
        "label": "Daily Spend Cap (adsets)",
        "tables": [
          "adsets"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        },
        "description": "",
        "join": [
          "insights",
          "ads",
          "creatives"
        ]
      },
      {
        "name": "dataFreshness",
        "requestColumn": "dataFreshness",
        "label": "Data Freshness",
        "tables": [
          "ads",
          "adsets",
          "creatives",
          "insights",
          "pixels_data",
          "pixels_list"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "YEAR_MONTH_DAY_HOUR",
          "semanticGroup": "DATETIME"
        },
        "description": "Used by Power My Analytics to improve report quality.",
        "join": []
      },
      {
        "name": "data_AddPaymentInfo",
        "requestColumn": "data_AddPaymentInfo",
        "label": "Live Adds of Payment Info (pixels_data)",
        "tables": [
          "pixels_data"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The hourly number of add payment info events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "data_AddToCart",
        "requestColumn": "data_AddToCart",
        "label": "Live Adds to Cart (pixels_data)",
        "tables": [
          "pixels_data"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The hourly number of add to cart events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "data_AddToWishlist",
        "requestColumn": "data_AddToWishlist",
        "label": "Live Adds to Wishlist (pixels_data)",
        "tables": [
          "pixels_data"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The hourly number of add to wishlist events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "data_CompleteRegistration",
        "requestColumn": "data_CompleteRegistration",
        "label": "Live Registrations Completed (pixels_data)",
        "tables": [
          "pixels_data"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The hourly number of complete registration events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "data_Contact",
        "requestColumn": "data_Contact",
        "label": "Live Contacts (pixels_data)",
        "tables": [
          "pixels_data"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The hourly number of contact events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "data_CustomizeProduct",
        "requestColumn": "data_CustomizeProduct",
        "label": "Live Products Customized (pixels_data)",
        "tables": [
          "pixels_data"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The hourly number of customize product events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "data_Donate",
        "requestColumn": "data_Donate",
        "label": "Live Donations (pixels_data)",
        "tables": [
          "pixels_data"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The hourly number of donate events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "data_FindLocation",
        "requestColumn": "data_FindLocation",
        "label": "Live Location Searches (pixels_data)",
        "tables": [
          "pixels_data"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The hourly number of find location events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "data_InitiateCheckout",
        "requestColumn": "data_InitiateCheckout",
        "label": "Live Checkouts Initiated (pixels_data)",
        "tables": [
          "pixels_data"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The hourly number of initiate checkout events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "data_Lead",
        "requestColumn": "data_Lead",
        "label": "Live Leads (pixels_data)",
        "tables": [
          "pixels_data"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The hourly number of leads attributed to your ads from Facebook-owned properties (including forms and Messenger) as well as off-Facebook leads tracked by one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "data_PageView",
        "requestColumn": "data_PageView",
        "label": "Live Landing Page Views (pixels_data)",
        "tables": [
          "pixels_data"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The hourly number of times a person clicked on an ad link and then successfully loaded the destination webpage or Instant Experience. To report on landing page views, you must have created a Facebook pixel.",
        "join": []
      },
      {
        "name": "data_Purchase",
        "requestColumn": "data_Purchase",
        "label": "Live Purchases (pixels_data)",
        "tables": [
          "pixels_data"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The hourly number of purchase events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "data_Schedule",
        "requestColumn": "data_Schedule",
        "label": "Live Appointments Scheduled (pixels_data)",
        "tables": [
          "pixels_data"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The hourly number of schedule events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "data_Search",
        "requestColumn": "data_Search",
        "label": "Live Searches (pixels_data)",
        "tables": [
          "pixels_data"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The hourly number of search events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "data_StartTrial",
        "requestColumn": "data_StartTrial",
        "label": "Live Trials Started (pixels_data)",
        "tables": [
          "pixels_data"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The hourly number of start trial events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "data_SubmitApplication",
        "requestColumn": "data_SubmitApplication",
        "label": "Live Applications Submitted (pixels_data)",
        "tables": [
          "pixels_data"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The hourly number of submit application events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "data_Subscribe",
        "requestColumn": "data_Subscribe",
        "label": "Live Subscriptions (pixels_data)",
        "tables": [
          "pixels_data"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The hourly number of subscribe events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "data_ViewContent",
        "requestColumn": "data_ViewContent",
        "label": "Live Content Views (pixels_data)",
        "tables": [
          "pixels_data"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The hourly number of view content events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "date",
        "requestColumn": "date",
        "label": "Date (insights, pixels_data, pixels_list)",
        "tables": [
          "insights",
          "pixels_data",
          "pixels_list"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "YEAR_MONTH_DAY",
          "semanticGroup": "DATETIME"
        },
        "description": "The dimension that determines how date-based data in a chart is handled (the time dimension).",
        "join": []
      },
      {
        "name": "date_start",
        "requestColumn": "date_start",
        "label": "Reporting Starts (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "YEAR_MONTH_DAY",
          "semanticGroup": "DATETIME"
        },
        "description": "The start date for your data. This is controlled by the date range you've selected for your reporting view.",
        "join": []
      },
      {
        "name": "date_stop",
        "requestColumn": "date_stop",
        "label": "Reporting Ends (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "YEAR_MONTH_DAY",
          "semanticGroup": "DATETIME"
        },
        "description": "The end date for your data. This is controlled by the date range you've selected for your reporting view.",
        "join": []
      },
      {
        "name": "destination_type",
        "requestColumn": "destination_type",
        "label": "Destination Type (adsets)",
        "tables": [
          "adsets"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "",
        "join": [
          "insights",
          "ads",
          "creatives"
        ]
      },
      {
        "name": "device_platform",
        "requestColumn": "device_platform",
        "label": "Device Platform (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "",
        "join": []
      },
      {
        "name": "dma_code",
        "requestColumn": "dma",
        "label": "DMA Code (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "METRO_CODE"
        },
        "customSql": "`dma` as `dma_code`",
        "description": "Designated Market Area of ad targeting",
        "join": []
      },
      {
        "name": "dma",
        "requestColumn": "dma",
        "label": "DMA (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "Designated Market Area of ad targeting",
        "join": []
      },
      {
        "name": "effective_status",
        "requestColumn": "effective_status",
        "label": "Effective Status (adsets)",
        "tables": [
          "adsets"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "",
        "join": [
          "insights",
          "ads",
          "creatives"
        ]
      },
      {
        "name": "enable_automatic_matching",
        "requestColumn": "enable_automatic_matching",
        "label": "Enable Automatic Matching (pixels_list)",
        "tables": [
          "pixels_list"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "NUMBER"
        },
        "description": "Represents whether automatic advanced matching is enabled for the pixel for identity matching purposes",
        "join": []
      },
      {
        "name": "end_time",
        "requestColumn": "end_time",
        "label": "End Time (adsets)",
        "tables": [
          "adsets"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "YEAR_MONTH_DAY_HOUR",
          "semanticGroup": "DATETIME"
        },
        "description": "",
        "join": [
          "insights",
          "ads",
          "creatives"
        ]
      },
      {
        "name": "estimated_ad_recall_rate",
        "requestColumn": "estimated_ad_recall_rate",
        "label": "Estimated Ad Recall Lift Rate (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "PERCENT"
        },
        "description": "The rate at which an estimated number of additional people, when asked, would remember seeing your ads within 2 days. This metric is only available for assets in the Brand awareness, Post engagement and Video views Objectives.",
        "join": []
      },
      {
        "name": "estimated_ad_recallers",
        "requestColumn": "estimated_ad_recallers",
        "label": "Estimated Ad Recall Lift (People) (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "An estimate of the number of additional people who may remember seeing your ads, if asked, within 2 days. This metric is only available for assets in the Brand awareness, Post engagement and Video views Objectives.",
        "join": []
      },
      {
        "name": "frequency_value",
        "requestColumn": "frequency_value",
        "label": "Frequency Value (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "",
        "join": []
      },
      {
        "name": "gender",
        "requestColumn": "gender",
        "label": "Gender (Ad Set Settings) (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The genders used in targeting for your ad set. This column does not apply to campaigns or ads, only ad sets.",
        "join": []
      },
      {
        "name": "hourly_stats_aggregated_by_advertiser_time_zone",
        "requestColumn": "hourly_stats_aggregated_by_advertiser_time_zone",
        "label": "Hourly Stats Aggregated By Advertiser Time Zone (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "",
        "join": []
      },
      {
        "name": "hourly_stats_aggregated_by_audience_time_zone",
        "requestColumn": "hourly_stats_aggregated_by_audience_time_zone",
        "label": "Hourly Stats Aggregated By Audience Time Zone (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "",
        "join": []
      },
      {
        "name": "image_url",
        "requestColumn": "image_url",
        "label": "Ad Image URL (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "IMAGE"
        },
        "description": "Location of the creative image",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "impression_device",
        "requestColumn": "impression_device",
        "label": "Impression Device (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "View your data by the devices people were using when they saw your ads. These values are estimated.",
        "join": []
      },
      {
        "name": "impressions",
        "requestColumn": "impressions",
        "label": "Impressions (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of times your ads were on screen.",
        "join": []
      },
      {
        "name": "inline_link_clicks",
        "requestColumn": "inline_link_clicks",
        "label": "Inline Link Clicks (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "DEPRECATED",
        "join": []
      },
      {
        "name": "inline_post_engagement",
        "requestColumn": "inline_post_engagement",
        "label": "Inline Post Engagement (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "DEPRECATED",
        "join": []
      },
      {
        "name": "instagram_actor_id",
        "requestColumn": "instagram_actor_id",
        "label": "Ad Instagram Actor ID (adsets, creatives)",
        "tables": [
          "adsets",
          "creatives"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "Unique identifier for Instagram Actor",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "instagram_story_id",
        "requestColumn": "instagram_story_id",
        "label": "Ad Instagram Story ID (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "Unique identifier for Instagram Story",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "is_dynamic_creative",
        "requestColumn": "is_dynamic_creative",
        "label": "Is Dynamic Creative (adsets)",
        "tables": [
          "adsets"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "",
        "join": [
          "insights",
          "ads",
          "creatives"
        ]
      },
      {
        "name": "last_fired_time",
        "requestColumn": "last_fired_time",
        "label": "Time Elapsed Percentage (pixels_list)",
        "tables": [
          "pixels_list"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "YEAR_MONTH_DAY_HOUR",
          "semanticGroup": "DATETIME"
        },
        "description": "The percentage of time in your total ad set schedule that has elapsed. This percentage is only available if your ad set schedule has an end date. This column does not apply to campaigns or ads, only ad sets.",
        "join": []
      },
      {
        "name": "learning_stage_info_conversions",
        "requestColumn": "learning_stage_info_conversions",
        "label": "Learning Stage Info Conversions (adsets)",
        "tables": [
          "adsets"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "",
        "join": [
          "insights",
          "ads",
          "creatives"
        ]
      },
      {
        "name": "lifetime_spend_cap",
        "requestColumn": "lifetime_spend_cap",
        "label": "Lifetime Spend Cap (adsets)",
        "tables": [
          "adsets"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        },
        "description": "",
        "join": [
          "insights",
          "ads",
          "creatives"
        ]
      },
      {
        "name": "link_url",
        "requestColumn": "link_url",
        "label": "Link (Ad Settings) (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "URL"
        },
        "description": "The URL that the call-to-action button or link in your ad directs people to.",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "month",
        "requestColumn": "month",
        "label": "Month (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "Can be used to report monthly metrics.  For Reach, this will report accurately for the entire Month.",
        "join": []
      },
      {
        "name": "name",
        "requestColumn": "name",
        "label": "Name (adsets, creatives, pixels_list)",
        "tables": [
          "adsets",
          "creatives",
          "pixels_list"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "Name of the pixel or creative",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "object_id",
        "requestColumn": "object_id",
        "label": "Ad Object ID (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "Unique identifier of the object",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "object_type",
        "requestColumn": "object_type",
        "label": "Ad Object Type (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The type of object",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "object_url",
        "requestColumn": "object_url",
        "label": "Ad Object URL (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "Location of the object",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "objective",
        "requestColumn": "objective",
        "label": "Objective (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The objective reflecting the goal you want to achieve with your advertising. It may be different from the selected objective of the campaign in some cases. This column does not apply to ad sets, only campaigns and ads.",
        "join": []
      },
      {
        "name": "outbound_clicks_outbound_click",
        "requestColumn": "outbound_clicks_outbound_click",
        "label": "Outbound Clicks (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of clicks on links that take people off Facebook-owned properties.",
        "join": []
      },
      {
        "name": "pixel_id",
        "requestColumn": "pixel_id",
        "label": "Facebook Pixel (pixels_data, pixels_list)",
        "tables": [
          "pixels_data",
          "pixels_list"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The Facebook pixel code used to report conversions and track website activity. This column does not apply to campaigns or ad sets, only ads.",
        "join": []
      },
      {
        "name": "place_page_id",
        "requestColumn": "place_page_id",
        "label": "Place Page ID (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "",
        "join": []
      },
      {
        "name": "platform_position",
        "requestColumn": "platform_position",
        "label": "Placement (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "View your data by placement where your ad was shown (ex: Facebook desktop News Feed, Instagram mobile News Feed). These values are estimated.",
        "join": []
      },
      {
        "name": "product_id",
        "requestColumn": "product_id",
        "label": "Product ID (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "",
        "join": []
      },
      {
        "name": "publisher_platform",
        "requestColumn": "publisher_platform",
        "label": "Publisher Platform (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "View your data by placement where your ad was shown and devices people were using when they saw your ads (ex: Facebook desktop News Feed, Instagram mobile News Feed). These values are estimated.",
        "join": []
      },
      {
        "name": "reach",
        "requestColumn": "reach",
        "label": "Reach (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "live": true,
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people who saw your ads at least once. Reach is different from impressions, which may include multiple views of your ads by the same people.",
        "join": []
      },
      {
        "name": "region",
        "requestColumn": "region",
        "label": "Region (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "STRING",
        "live": true,
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "REGION"
        },
        "description": "Insights region",
        "join": []
      },
      {
        "name": "spend",
        "requestColumn": "spend",
        "label": "Amount Spent (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        },
        "description": "The estimated total amount of money you've spent on your campaign, ad set or ad during its schedule.",
        "join": []
      },
      {
        "name": "start_time",
        "requestColumn": "start_time",
        "label": "Pixel Start Time (adsets, pixels_data)",
        "tables": [
          "adsets",
          "pixels_data"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "YEAR_MONTH_DAY_HOUR",
          "semanticGroup": "DATETIME"
        },
        "description": "The start time of the stats, in the format of Unix or ISO 8601 timestamp",
        "join": [
          "insights",
          "ads",
          "creatives"
        ]
      },
      {
        "name": "status",
        "requestColumn": "status",
        "label": "Delivery (adsets, creatives)",
        "tables": [
          "adsets",
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The current status of your campaign, ad set or ad delivery.",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "story_link",
        "requestColumn": "story_link",
        "label": "Story Link (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "story_video_link",
        "requestColumn": "story_video_link",
        "label": "Story Video Link (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "template_url",
        "requestColumn": "template_url",
        "label": "Destination (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The Page or app being promoted in post engagement ads. This column does not apply to campaigns or ad sets, only ads.",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "thumbnail_url",
        "requestColumn": "thumbnail_url",
        "label": "Ad Thumbnail URL (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "IMAGE"
        },
        "description": "Location of the creative's thumbnail",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "title",
        "requestColumn": "title",
        "label": "Headline (Ad Settings) (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The text displayed in the title of your ad. This column does not apply to campaigns or ad sets, only ads.",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "unique_actions_add_payment_info",
        "requestColumn": "unique_actions_add_payment_info",
        "label": "Unique Adds of Payment Info (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The estimated number of people who submitted payment info.",
        "join": []
      },
      {
        "name": "unique_actions_add_to_wishlist",
        "requestColumn": "unique_actions_add_to_wishlist",
        "label": "Unique Adds to Wishlist (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The estimated number of people who added items to their wishlist.",
        "join": []
      },
      {
        "name": "unique_actions_checkin",
        "requestColumn": "unique_actions_checkin",
        "label": "Unique Check-Ins (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with check-ins to your Facebook Page that are attributed to your ads. If your Page has a physical address associated with it, people can check in to your Page when they update their status in their Facebook News Feed or Timeline.",
        "join": []
      },
      {
        "name": "unique_actions_comment",
        "requestColumn": "unique_actions_comment",
        "label": "Unique Post Comments (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with comments on your ads.",
        "join": []
      },
      {
        "name": "unique_actions_complete_registration",
        "requestColumn": "unique_actions_complete_registration",
        "label": "Unique Registrations Completed (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The estimated number of people who registered.",
        "join": []
      },
      {
        "name": "unique_actions_initiate_checkout",
        "requestColumn": "unique_actions_initiate_checkout",
        "label": "Unique Checkouts Initiated (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The estimated number of people who initiated checkouts.",
        "join": []
      },
      {
        "name": "unique_actions_landing_page_view",
        "requestColumn": "unique_actions_landing_page_view",
        "label": "Unique Landing Page Views (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people who caused a landing page view.",
        "join": []
      },
      {
        "name": "unique_actions_lead",
        "requestColumn": "unique_actions_lead",
        "label": "Unique Leads (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with leads attributed to your ads from Facebook-owned properties (including forms and Messenger) as well as off-Facebook leads tracked by one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "unique_actions_like",
        "requestColumn": "unique_actions_like",
        "label": "Unique Page Likes (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with likes of your Facebook Page attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_link_click",
        "requestColumn": "unique_actions_link_click",
        "label": "Unique Link Clicks (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people who performed a link click.",
        "join": []
      },
      {
        "name": "unique_actions_mobile_app_install",
        "requestColumn": "unique_actions_mobile_app_install",
        "label": "Unique Mobile App Installs (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with installs of your mobile app that were recorded as app events and attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_offline_conversion__add_to_cart",
        "requestColumn": "unique_actions_offline_conversion.add_to_cart",
        "label": "Unique Offline Adds to Cart (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with add to cart events that were recorded by your offline events data and attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_offline_conversion__complete_registration",
        "requestColumn": "unique_actions_offline_conversion.complete_registration",
        "label": "Unique Offline Registrations Completed (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with complete registration events that were recorded by your offline events data and attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_offline_conversion__lead",
        "requestColumn": "unique_actions_offline_conversion.lead",
        "label": "Unique Offline Leads (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with lead events that were recorded by your offline events data and attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_offline_conversion__other",
        "requestColumn": "unique_actions_offline_conversion.other",
        "label": "Unique Offline Other Conversions (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with other events that were recorded by your offline events data and attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_offline_conversion__purchase",
        "requestColumn": "unique_actions_offline_conversion.purchase",
        "label": "Unique Offline Purchases (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with purchase events that were recorded by your offline events data and attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_offsite_conversion",
        "requestColumn": "unique_actions_offsite_conversion",
        "label": "Unique Website Conversions (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of unique people who with conversion events attributed to your ads (estimated)",
        "join": []
      },
      {
        "name": "unique_actions_offsite_conversion__fb_pixel_add_payment_info",
        "requestColumn": "unique_actions_offsite_conversion.fb_pixel_add_payment_info",
        "label": "Unique Website Adds of Payment Info (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with add payment info events tracked by the pixel on your website and attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_offsite_conversion__fb_pixel_add_to_cart",
        "requestColumn": "unique_actions_offsite_conversion.fb_pixel_add_to_cart",
        "label": "Unique Website Adds to Cart (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with add to cart events tracked by the pixel on your website and attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_offsite_conversion__fb_pixel_add_to_wishlist",
        "requestColumn": "unique_actions_offsite_conversion.fb_pixel_add_to_wishlist",
        "label": "Unique Website Adds to Wishlist (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people who performed add to wishlist events tracked by the pixel on your website and attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_offsite_conversion__fb_pixel_complete_registration",
        "requestColumn": "unique_actions_offsite_conversion.fb_pixel_complete_registration",
        "label": "Unique Website Registrations Completed (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with complete registration events tracked by the pixel on your website and attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_offsite_conversion__fb_pixel_initiate_checkout",
        "requestColumn": "unique_actions_offsite_conversion.fb_pixel_initiate_checkout",
        "label": "Unique Website Checkouts Initiated (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people who initiated checkout events tracked by the pixel on your website and attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_offsite_conversion__fb_pixel_lead",
        "requestColumn": "unique_actions_offsite_conversion.fb_pixel_lead",
        "label": "Unique Website Leads (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with lead events tracked by the pixel on your website and attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_offsite_conversion__fb_pixel_purchase",
        "requestColumn": "unique_actions_offsite_conversion.fb_pixel_purchase",
        "label": "Unique Website Purchases (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with purchase events tracked by the pixel on your website and attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_offsite_conversion__fb_pixel_search",
        "requestColumn": "unique_actions_offsite_conversion.fb_pixel_search",
        "label": "Unique Website Searches (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with search events tracked by the pixel on your website and attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_offsite_conversion__fb_pixel_view_content",
        "requestColumn": "unique_actions_offsite_conversion.fb_pixel_view_content",
        "label": "Unique Website Content Views (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with view content events tracked by the pixel on your website and attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_omni_achievement_unlocked",
        "requestColumn": "unique_actions_omni_achievement_unlocked",
        "label": "Unique Achievements Unlocked (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The estimated number of people who unlocked achievements.",
        "join": []
      },
      {
        "name": "unique_actions_omni_activate_app",
        "requestColumn": "unique_actions_omni_activate_app",
        "label": "Unique App Activations (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The estimated number of people who performed app activations.",
        "join": []
      },
      {
        "name": "unique_actions_omni_add_to_cart",
        "requestColumn": "unique_actions_omni_add_to_cart",
        "label": "Unique Adds to Cart (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The estimated number of people who added items to their cart.",
        "join": []
      },
      {
        "name": "unique_actions_omni_app_install",
        "requestColumn": "unique_actions_omni_app_install",
        "label": "Unique App Installs (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of unique people who took this action attributed to your ads (estimated)",
        "join": []
      },
      {
        "name": "unique_actions_omni_complete_registration",
        "requestColumn": "unique_actions_omni_complete_registration",
        "label": "Unique Registrations Completed (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The estimated number of people who registered.",
        "join": []
      },
      {
        "name": "unique_actions_omni_initiated_checkout",
        "requestColumn": "unique_actions_omni_initiated_checkout",
        "label": "Unique Checkouts Initiated (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The estimated number of people who initiated checkouts.",
        "join": []
      },
      {
        "name": "unique_actions_omni_level_achieved",
        "requestColumn": "unique_actions_omni_level_achieved",
        "label": "Unique Levels Completed (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The estimated number of people who achieved levels.",
        "join": []
      },
      {
        "name": "unique_actions_omni_purchase",
        "requestColumn": "unique_actions_omni_purchase",
        "label": "Unique Purchases (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The estimated number of people who completed at least one purchase.",
        "join": []
      },
      {
        "name": "unique_actions_omni_rate",
        "requestColumn": "unique_actions_omni_rate",
        "label": "Unique Ratings Submitted (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "PERCENT"
        },
        "description": "The estimated number of people who submitted ratings.",
        "join": []
      },
      {
        "name": "unique_actions_omni_search",
        "requestColumn": "unique_actions_omni_search",
        "label": "Unique Searches (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The estimated number of people who searched.",
        "join": []
      },
      {
        "name": "unique_actions_omni_spend_credits",
        "requestColumn": "unique_actions_omni_spend_credits",
        "label": "Unique Credit Spends (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The estimated number of people who spent credits.",
        "join": []
      },
      {
        "name": "unique_actions_omni_tutorial_completion",
        "requestColumn": "unique_actions_omni_tutorial_completion",
        "label": "Unique Tutorials Completed (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The estimated number of people who completed tutorials.",
        "join": []
      },
      {
        "name": "unique_actions_omni_view_content",
        "requestColumn": "unique_actions_omni_view_content",
        "label": "Unique Content Views (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The estimated number of people who viewed content.",
        "join": []
      },
      {
        "name": "unique_actions_onsite_conversion__add_to_cart",
        "requestColumn": "unique_actions_onsite_conversion.add_to_cart",
        "label": "Unique On-Facebook Adds to Cart (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with add to cart actions within a Facebook-owned property (such as Pages or Messenger) and attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_onsite_conversion__add_to_wishlist",
        "requestColumn": "unique_actions_onsite_conversion.add_to_wishlist",
        "label": "Unique On-Facebook Adds to Wishlist (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with items added to a wishlist within a Facebook-owned property and attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_onsite_conversion__find_location",
        "requestColumn": "unique_actions_onsite_conversion.find_location",
        "label": "Unique Location Searches (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of users with find location events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "join": []
      },
      {
        "name": "unique_actions_onsite_conversion__flow_complete",
        "requestColumn": "unique_actions_onsite_conversion.flow_complete",
        "label": "Unique On-Facebook Workflow Completions (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people who completed a workflow within a Facebook-owned property (such as Pages or Messenger) and attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_onsite_conversion__lead",
        "requestColumn": "unique_actions_onsite_conversion.lead",
        "label": "Unique On-Facebook Leads (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people with leads submitted on Facebook-owned property (including forms and Messenger) and attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_onsite_conversion__messaging_block",
        "requestColumn": "unique_actions_onsite_conversion.messaging_block",
        "label": "Unique Blocked Messaging Connections (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people that blocked a messaging connection with your business, attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_onsite_conversion__post_save",
        "requestColumn": "unique_actions_onsite_conversion.post_save",
        "label": "Unique On-Facebook Post Saves (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "DEPRECATED",
        "join": []
      },
      {
        "name": "unique_actions_onsite_conversion__purchase",
        "requestColumn": "unique_actions_onsite_conversion.purchase",
        "label": "Unique On-Facebook Purchases (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of unique people who took this action attributed to your ads (estimated)",
        "join": []
      },
      {
        "name": "unique_actions_onsite_conversion__view_content",
        "requestColumn": "unique_actions_onsite_conversion.view_content",
        "label": "Unique On-Facebook Content Views (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of unique people who took this action attributed to your ads (estimated)",
        "join": []
      },
      {
        "name": "unique_actions_page_engagement",
        "requestColumn": "unique_actions_page_engagement",
        "label": "Unique Page Engagement (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people who took action on your Facebook Page and its posts, attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_photo_view",
        "requestColumn": "unique_actions_photo_view",
        "label": "Unique Photo Views (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of unique people with views of photos on your Page or posts that are attributed to your ads. Photo views are counted when people click on photos to view them.",
        "join": []
      },
      {
        "name": "unique_actions_post_engagement",
        "requestColumn": "unique_actions_post_engagement",
        "label": "Unique Post Engagement (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The total number of people who took actions involving your ads.",
        "join": []
      },
      {
        "name": "unique_actions_post_reaction",
        "requestColumn": "unique_actions_post_reaction",
        "label": "Unique Post Reactions (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of unique people who took this action attributed to your ads (estimated)",
        "join": []
      },
      {
        "name": "unique_actions_rsvp",
        "requestColumn": "unique_actions_rsvp",
        "label": "Unique Event Responses (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people who responded Interested or Going to your Facebook event, attributed to your ads.",
        "join": []
      },
      {
        "name": "unique_actions_video_view",
        "requestColumn": "unique_actions_video_view",
        "label": "Unique 3-Second Continuous Video Plays (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of unique people who took this action attributed to your ads (estimated)",
        "join": []
      },
      {
        "name": "unique_actions_view_content",
        "requestColumn": "unique_actions_view_content",
        "label": "Unique Content Views (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The estimated number of people who viewed content.",
        "join": []
      },
      {
        "name": "unique_clicks",
        "requestColumn": "unique_clicks",
        "label": "Unique Clicks (All) (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people who performed a click (all).",
        "join": []
      },
      {
        "name": "unique_ctr",
        "requestColumn": "unique_ctr",
        "label": "Unique CTR (All) (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The percentage of people who saw your ad and performed a unique click (all).",
        "join": []
      },
      {
        "name": "unique_link_clicks_ctr",
        "requestColumn": "unique_link_clicks_ctr",
        "label": "Unique CTR (Link Click-Through Rate) (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The percentage of people who saw your ad and performed a link click.",
        "join": []
      },
      {
        "name": "unique_outbound_clicks_outbound_click",
        "requestColumn": "unique_outbound_clicks_outbound_click",
        "label": "Unique Outbound Clicks (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of people who performed an outbound click.",
        "join": []
      },
      {
        "name": "updated_time",
        "requestColumn": "updated_time",
        "label": "Updated Time (adsets)",
        "tables": [
          "adsets"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "YEAR_MONTH_DAY_HOUR",
          "semanticGroup": "DATETIME"
        },
        "description": "",
        "join": [
          "insights",
          "ads",
          "creatives"
        ]
      },
      {
        "name": "url_tags",
        "requestColumn": "url_tags",
        "label": "URL Parameters (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "The URL parameters used to track advertising effectiveness. This column does not apply to campaigns or ad sets, only ads.",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "use_new_app_click",
        "requestColumn": "use_new_app_click",
        "label": "Use New App Click (adsets)",
        "tables": [
          "adsets"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "",
        "join": [
          "insights",
          "ads",
          "creatives"
        ]
      },
      {
        "name": "utm_campaign",
        "requestColumn": "utm_campaign",
        "label": "Ad UTM Campaign (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "Tracking parameter for campaign",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "utm_content",
        "requestColumn": "utm_content",
        "label": "Ad UTM Content (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "Tracking parameter for content",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "utm_medium",
        "requestColumn": "utm_medium",
        "label": "Ad UTM Medium (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "Tracking parameter for medium",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "utm_source",
        "requestColumn": "utm_source",
        "label": "Ad UTM Source (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "Tracking parameter for source",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "utm_term",
        "requestColumn": "utm_term",
        "label": "Ad UTM Term (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "Tracking parameter for term",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "video_30_sec_watched_actions_video_view",
        "requestColumn": "video_30_sec_watched_actions_video_view",
        "label": "Video 30 Sec Watched Actions (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of times your video played for at least 30 seconds, or for nearly its total length if it's shorter than 30 seconds.",
        "join": []
      },
      {
        "name": "video_avg_time_watched_actions_video_view",
        "requestColumn": "video_avg_time_watched_actions_video_view",
        "label": "Video Average Play Time (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The average time a video was played, including any time spent replaying the video for a single impression.",
        "join": []
      },
      {
        "name": "video_p100_watched_actions_video_view",
        "requestColumn": "video_p100_watched_actions_video_view",
        "label": "Video Plays at 100 percent (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of times your video was played at 100% of its length, including plays that skipped to this point.",
        "join": []
      },
      {
        "name": "video_p25_watched_actions_video_view",
        "requestColumn": "video_p25_watched_actions_video_view",
        "label": "Video Plays at 25 percent (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of times your video was played at 25% of its length, including plays that skipped to this point.",
        "join": []
      },
      {
        "name": "video_p50_watched_actions_video_view",
        "requestColumn": "video_p50_watched_actions_video_view",
        "label": "Video Plays at 50 percent (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of times your video was played at 50% of its length, including plays that skipped to this point.",
        "join": []
      },
      {
        "name": "video_p75_watched_actions_video_view",
        "requestColumn": "video_p75_watched_actions_video_view",
        "label": "Video Plays at 75 percent (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of times your video was played at 75% of its length, including plays that skipped to this point.",
        "join": []
      },
      {
        "name": "video_p95_watched_actions_video_view",
        "requestColumn": "video_p95_watched_actions_video_view",
        "label": "Video Plays at 95 percent (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of times your video was played at 95% of its length, including plays that skipped to this point.",
        "join": []
      },
      {
        "name": "video_play_actions_video_view",
        "requestColumn": "video_play_actions_video_view",
        "label": "Video Plays (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of times your video starts to play. This is counted for each impression of a video, and excludes replays. This metric is in development.",
        "join": []
      },
      {
        "name": "video_thruplay_watched_actions_video_view",
        "requestColumn": "video_thruplay_watched_actions_video_view",
        "label": "ThruPlays (insights)",
        "tables": [
          "insights"
        ],
        "dataType": "NUMBER",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC",
          "semanticType": "NUMBER"
        },
        "description": "The number of times your video was played to completion, or for at least 15 seconds.",
        "join": []
      },
      {
        "name": "website_url",
        "requestColumn": "website_url",
        "label": "Website URL (creatives)",
        "tables": [
          "creatives"
        ],
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "TEXT"
        },
        "description": "View your data by website URL. These values are estimated.",
        "join": [
          "insights",
          "ads"
        ]
      },
      {
        "name": "configName",
        "label": "Entity Name",
        "description": "Individual page, profile, ads account or account for the data source.",
        "dataType": "STRING",
        "tables": [
          "insights",
          "ads",
          "adsets",
          "creatives",
          "pixels_data",
          "pixels_list"
        ],
        "join": []
      },
      {
        "name": "Subscription",
        "label": "PMA Subscription ID",
        "description": "Used by Power My Analytics for billing and user-identification with our support staff.",
        "dataType": "STRING",
        "tables": [
          "insights",
          "ads",
          "adsets",
          "creatives",
          "pixels_data",
          "pixels_list"
        ],
        "join": []
      },
      {
        "name": "Trial",
        "label": "PMA Trial Status",
        "description": "Used by Power My Analytics to show trial as Active, Expired or number of days remaining.",
        "dataType": "STRING",
        "tables": [
          "insights",
          "ads",
          "adsets",
          "creatives",
          "pixels_data",
          "pixels_list"
        ],
        "join": []
      },
      {
        "name": "Payment",
        "label": "PMA Payment URL",
        "description": "Used by Power My Analytics to provide URL to activate your account, or to see the billing information.",
        "dataType": "STRING",
        "tables": [
          "insights",
          "ads",
          "adsets",
          "creatives",
          "pixels_data",
          "pixels_list"
        ],
        "join": []
      },
      {
        "name": "MinDate",
        "label": "PMA Minimum Cached Data Date",
        "description": "Used by Power My Analytics to indicate minimum cached data date.",
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "YEAR_MONTH_DAY",
          "semanticGroup": "DATETIME"
        },
        "tables": [
          "insights",
          "ads",
          "adsets",
          "creatives",
          "pixels_data",
          "pixels_list"
        ],
        "join": []
      },
      {
        "name": "MaxDate",
        "label": "PMA Maximum Cached Data Date",
        "description": "Used by Power My Analytics to indicate maximum cached data date.",
        "dataType": "STRING",
        "semantics": {
          "conceptType": "DIMENSION",
          "semanticType": "YEAR_MONTH_DAY",
          "semanticGroup": "DATETIME"
        },
        "tables": [
          "insights",
          "ads",
          "adsets",
          "creatives",
          "pixels_data",
          "pixels_list"
        ],
        "join": []
      },
      {
        "name": "actions_1704571506322740",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - My Bahamas- Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.1704571506322740\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_1155127624634723",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Dunmore Town -Learn More - Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.1155127624634723\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_733165610472126",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Book Now JackRabbit - Check Avail (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.733165610472126\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2137059133047603",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Fly Away - Sign Me Up Bottom (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2137059133047603\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_602537386922739",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Island Hopping - Sign me up - Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.602537386922739\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2177443865857949",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Surfer's Beach - Learn More - Map (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2177443865857949\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_704095117071488",
        "tables": [
          "insights"
        ],
        "label": "BMOT Learn To Dive Microsite Video Click On Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.704095117071488\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_1934280990199011",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Surfer's Beach - Video Click -Pop Up (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.1934280990199011\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_264368184220029",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Freeport - Sign me up - want to do this (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.264368184220029\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_276078569868097",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Chat - Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.276078569868097\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2527728033904914",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Call Now - ENG - All PGs (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2527728033904914\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_295605631393361",
        "tables": [
          "insights"
        ],
        "label": "BMOT - EAHG - Let's Go Quad (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.295605631393361\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_308854383052478",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Island Hopping- Learn More - Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.308854383052478\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2216230275255275",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Fly Away - Learn More Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2216230275255275\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_1925978120770625",
        "tables": [
          "insights"
        ],
        "label": "BMOT - The Nassau - Junkanoo  -Video Click -Pop up (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.1925978120770625\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_417876862120500",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Private Pilot - Credit Offer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.417876862120500\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2292348764364435",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Lady Di - Sign me up (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2292348764364435\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_621686911572968",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Nassau - Potter's Cay - Video Click (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.621686911572968\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2036895156425113",
        "tables": [
          "insights"
        ],
        "label": "BMOT-  Fly Away - Learn More Quad (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2036895156425113\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_189944401914017",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Surfer's Beach - Sign me up - want to do (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.189944401914017\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_227299784589836",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Island Hopping - Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.227299784589836\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2216757545061634",
        "tables": [
          "insights"
        ],
        "label": "BMOT - EAHG - Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2216757545061634\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2129763843989530",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Romance - Weddings - Start Planning (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2129763843989530\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2129768620377874",
        "tables": [
          "insights"
        ],
        "label": "BMOT - The Nassau - Potters Cay - Video Click -Pop (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2129768620377874\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_340698663159730",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Your Island is Calling-Video Click -Pop up (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.340698663159730\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_322683788365199",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Fly Away - Pop Up Sign Up (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.322683788365199\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_249555402387154",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Nassau - Downtown Nassau - Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.249555402387154\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2808224075858909",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Fly Away - Video Click (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2808224075858909\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_691792534528085",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Dunmore Town - Learn More - Map (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.691792534528085\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_1792943570827571",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Island Hopping- Video Click - Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.1792943570827571\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_475229843231253",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Freeport - Quad - LetsGo (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.475229843231253\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_577137942788988",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Romance - Sandbar Wedding - Learn More Quad (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.577137942788988\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_282476335733017",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Lady Di - Video Click - Pop up (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.282476335733017\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_1544309682337615",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Freeport  - Learn More - Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.1544309682337615\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_451414888934452",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas ES - My Bahamas- Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.451414888934452\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_1887213581574677",
        "tables": [
          "insights"
        ],
        "label": "BMOT - PeopleToPeople - Signmeup - Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.1887213581574677\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_186692628696942",
        "tables": [
          "insights"
        ],
        "label": "BMOT -  Lady Di - Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.186692628696942\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_655994004840488",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Hawks Nest Resort Offer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.655994004840488\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_202804570579792",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Things to do - Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.202804570579792\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_351101878984302",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Your Island is Calling - Sign me up -Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.351101878984302\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_388703368351925",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Fly Away - Video Click - Middle Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.388703368351925\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_1921107428182440",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Deals Packages - Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.1921107428182440\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_260788011173161",
        "tables": [
          "insights"
        ],
        "label": "BMOT - EAHG - Surfer's Beach - Learn More button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.260788011173161\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_774458992938855",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Fly Away - Sign Me Up Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.774458992938855\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_459740788177587",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Lady Di - Quad - LetsGo (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.459740788177587\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_674406113010620",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Island Hopping - Video Click (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.674406113010620\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_324566498096776",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Island Hopping- Learn More - Map (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.324566498096776\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_1102044609974998",
        "tables": [
          "insights"
        ],
        "label": "BMOT- Bahamas ES - Alojamiento - Apply Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.1102044609974998\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_875637236206860",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Captain Bills Blue Hole - Video Click (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.875637236206860\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_209313473295860",
        "tables": [
          "insights"
        ],
        "label": "BMOT - The Nassau - Fish Fry - Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.209313473295860\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_344614159502336",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas ES -  Sign-up - Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.344614159502336\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_825150787688831",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Book Now - Button Header (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.825150787688831\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2274158352658115",
        "tables": [
          "insights"
        ],
        "label": "BMOT - EAHG - Learn More - Map (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2274158352658115\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_421537461762390",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Freeport Sign Me Up (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.421537461762390\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_661525557560422",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Place Property - Details Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.661525557560422\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_493018664539120",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Freeport - Sign me up - Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.493018664539120\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_552176125253272",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Freeport  - Video Click - Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.552176125253272\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_306657869906286",
        "tables": [
          "insights"
        ],
        "label": "BMOT- Bahamas - Places to Stay - Apply Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.306657869906286\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_325642811559233",
        "tables": [
          "insights"
        ],
        "label": "BMOT - The Nassau - Potters Cay - Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.325642811559233\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2290486441278629",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas ES - Alojamiento - Detalles Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2290486441278629\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_271844723599318",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Lady Di - Video Click (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.271844723599318\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_343720156280559",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Romance - Sandbar Learn More (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.343720156280559\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2357226767692287",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Surfer's Beach - Sign Me Up (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2357226767692287\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_1979574775488783",
        "tables": [
          "insights"
        ],
        "label": "BMOT - EAHG -  Sign me up - want to do this (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.1979574775488783\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_1283424901820029",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Lady Di - Video Click (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.1283424901820029\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2002979046402399",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Surfer's Beach - Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2002979046402399\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_986730914832764",
        "tables": [
          "insights"
        ],
        "label": "BMOT - EAHG - SignMeUp - Floating (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.986730914832764\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_457193304854235",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Romance - Weddings - Start Planning Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.457193304854235\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_294826221289601",
        "tables": [
          "insights"
        ],
        "label": "BMOT - PeopleToPeople - LetsDoThisButton (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.294826221289601\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_272051763966817",
        "tables": [
          "insights"
        ],
        "label": "BMOT Zoom Background Video Downloads (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.272051763966817\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_342064999849248",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Instant Credit Offer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.342064999849248\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_335623663786071",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Island Hopping - Sign Me Up (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.335623663786071\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_514174672345644",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Dunmore Town - Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.514174672345644\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_1979175705712961",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Island Hopping- Sign me up - Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.1979175705712961\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_1961214207510842",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas -  Sign-up - Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.1961214207510842\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2008887032571050",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas ES -  Book Now JackRabbit - Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2008887032571050\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_454010088409434",
        "tables": [
          "insights"
        ],
        "label": "BMOT - EAHG - Learn More button - Dunmore Town (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.454010088409434\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2251236645132614",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Flamingo Bay Offer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2251236645132614\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_330434104176119",
        "tables": [
          "insights"
        ],
        "label": "BMOT-Nassau-DowntownNassau-SignMeUp-Want To Do (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.330434104176119\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2146080192271392",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Lady Di - Learn More - Map (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2146080192271392\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_813390815720613",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Romance - Sandbar Wedding -Sign Me Up Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.813390815720613\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_395851140993700",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas ES - Chat - Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.395851140993700\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_187378498863143",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Nassau - PeopleToPeople-Learn More-Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.187378498863143\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_665282154271805",
        "tables": [
          "insights"
        ],
        "label": "BMOT Androsia Video Clicks (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.665282154271805\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_1127343420784108",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Book Now JackRabbit - Room Only (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.1127343420784108\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_515633572206173",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Freeport Island - HomePage (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.515633572206173\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2185052521508860",
        "tables": [
          "insights"
        ],
        "label": "BMOT - PeopleToPeople - Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2185052521508860\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_286307548678197",
        "tables": [
          "insights"
        ],
        "label": "BMOT - The Nassau - Junkanoo - Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.286307548678197\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_1063798917130501",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Book Now Center Search- Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.1063798917130501\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_561715047699171",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Surfer's Beach - Video Click (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.561715047699171\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_274035510071843",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas Aviation -  Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.274035510071843\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_183681399597738",
        "tables": [
          "insights"
        ],
        "label": "BMOT - CaptainBillsBlueHole - Sign Up (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.183681399597738\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_1828142407299723",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Freeport - Video Click (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.1828142407299723\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_310343512995627",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Lady Di Video Click (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.310343512995627\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_515149729003789",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Lady Di - Sign me up - want to do this (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.515149729003789\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_269548837169100",
        "tables": [
          "insights"
        ],
        "label": "BMOT-Lady Di-Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.269548837169100\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_1120243228181011",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Staniel Cay Yacht Offer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.1120243228181011\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_322149605268401",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Nassau - PeopleToPeople - Video Click - Pop (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.322149605268401\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_861573497375367",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Surfer's Beach - Video Click (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.861573497375367\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2245660908862320",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Romance - Sandbar - Sign Up On Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2245660908862320\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_583652652126524",
        "tables": [
          "insights"
        ],
        "label": "BMOT - EAHG -  Sign me up - want to do this (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.583652652126524\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_414780105701373",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Place Property - Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.414780105701373\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_349275069035054",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Your Island Is Calling - Learn More (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.349275069035054\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_499925013788284",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas -  Book Now JackRabbit - Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.499925013788284\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_646588529116893",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Your Island Is Calling - Video Click (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.646588529116893\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2439538346290612",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Island Hopping- Learn More - Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2439538346290612\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_300372737515986",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Lady Di - Video Click (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.300372737515986\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_669362196839776",
        "tables": [
          "insights"
        ],
        "label": "BMOT - EAHG - Learn More (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.669362196839776\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_361476987724789",
        "tables": [
          "insights"
        ],
        "label": "BMOT - EAHG - Learn More Button - Lady Di (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.361476987724789\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_540425656420444",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Surfer's Beach - Sign me up - Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.540425656420444\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_503890750051399",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Nassau - Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.503890750051399\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2267858140150487",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas ES - Book Now Center Search - But (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2267858140150487\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_982579991921425",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Islands - Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.982579991921425\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_313068732971989",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas ES - Como llegar - Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.313068732971989\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_346707172551098",
        "tables": [
          "insights"
        ],
        "label": "BMOT - IslandHopping - Quad - LetsGo (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.346707172551098\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2366166583705378",
        "tables": [
          "insights"
        ],
        "label": "BMOT - The Nassau Overview - MicroStory Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2366166583705378\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_412575309587822",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - GMV Freeport - Learn More (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.412575309587822\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_440321039895909",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Nassau - Junkanoo - Video Click (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.440321039895909\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_351077848976337",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Dunmore Town - Sign me up - want to do this (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.351077848976337\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2134331226639526",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Place to Stay - Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2134331226639526\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_177367529881382",
        "tables": [
          "insights"
        ],
        "label": "BMOT-The Nassau - Potters Cay -Sign me up - Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.177367529881382\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_454869038610052",
        "tables": [
          "insights"
        ],
        "label": "BMOT - EAHG - Sign me up (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.454869038610052\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_599853090704715",
        "tables": [
          "insights"
        ],
        "label": "Virtual Shoot Out Getaway Submission (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.599853090704715\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_293659112022146",
        "tables": [
          "insights"
        ],
        "label": "BMOT Fly Fishing Video Click (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.293659112022146\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2235141106771888",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Your Island is Calling - Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2235141106771888\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_339960033356341",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - GMV Freeport - Grab Deal (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.339960033356341\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_251197602222603",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Island Hopping- Sign me up - want to do (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.251197602222603\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_884341045110219",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas -  Explore - Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.884341045110219\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_805907816466460",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas Aviation -  Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.805907816466460\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_451968945341708",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Fly Away - Video Click - Hero Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.451968945341708\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_494253784419476",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Lady Di - Sign me up - Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.494253784419476\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2146000529058575",
        "tables": [
          "insights"
        ],
        "label": "BMOT - EAHG  - Learn More button - Island Hopping (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2146000529058575\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_679783609073917",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Nassau - PeopleToPeople- Video Click - Foot (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.679783609073917\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_344059672995087",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Junkanoo  - Learn More - Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.344059672995087\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_291205904761266",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Search - Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.291205904761266\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_220283521987847",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - All Visitors - Page (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.220283521987847\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_184857175759548",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Dunmore Town - Sign me up - Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.184857175759548\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_877026162683476",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Nassau - People To People - Video Click (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.877026162683476\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_720524698318249",
        "tables": [
          "insights"
        ],
        "label": "BMOT - EAHG - Sign me up - Footer (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.720524698318249\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_1876771299296213",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Book Now JackRabbit - Check Avail (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.1876771299296213\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_408428539726138",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Fly Away- Play Lenny Kravitz Pop Up Video (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.408428539726138\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_673810210063799",
        "tables": [
          "insights"
        ],
        "label": "BMOT Zoom Image Downloads (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.673810210063799\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_355779488491451",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Island Hopping- Video Click - Pop up (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.355779488491451\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_430509601088989",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas ES - Reserva ahora - Button Header (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.430509601088989\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2208070286079834",
        "tables": [
          "insights"
        ],
        "label": "BMOT -  Island Hopping- Video Click (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2208070286079834\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_3281828215176831",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas ES - Book Now JackRabbit - Check Av (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.3281828215176831\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_275354413197622",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Bahamas - Get Here - Button (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.275354413197622\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_359310344957057",
        "tables": [
          "insights"
        ],
        "label": "BMOT - Romance - Sandbar - Connect w/A Specialist (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.359310344957057\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "actions_2122231781362370",
        "tables": [
          "insights"
        ],
        "label": "BMOT-Nassau-PeopleToPeople-Sign Me Up - Want To (insights)",
        "description": "",
        "dataType": "NUMBER",
        "formula": "CAST(REGEXP_EXTRACT(custom, 'actions_offsite_conversion.custom.2122231781362370\":\"(.*?)\"') AS NUMBER)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "NUMERIC"
        }
      },
      {
        "name": "cost_per_action_type_checkin",
        "tables": [
          "insights"
        ],
        "label": "Cost per Check-Ins (insights)",
        "description": "Cost per The number of check-ins to your Facebook Page that are attributed to your ads. If your Page has a physical address associated with it, people can check in to your Page when they update their status in their Facebook News Feed or Timeline.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_checkin)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_comment",
        "tables": [
          "insights"
        ],
        "label": "Cost per Post Comments (insights)",
        "description": "Cost per The number of comments on your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_comment)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_mobile_app_install",
        "tables": [
          "insights"
        ],
        "label": "Cost per Mobile App Installs (insights)",
        "description": "Cost per The number of installs of your mobile app that were recorded as app events and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_mobile_app_install)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_offline_conversion__add_to_cart",
        "tables": [
          "insights"
        ],
        "label": "Cost per Offline Adds to Cart (insights)",
        "description": "Cost per The number of add to cart events that were recorded by your offline events data and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_offline_conversion__add_to_cart)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_offline_conversion__complete_registration",
        "tables": [
          "insights"
        ],
        "label": "Cost per Offline Registrations Completed (insights)",
        "description": "Cost per The number of complete registration events that were recorded by your offline events data and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_offline_conversion__complete_registration)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_offline_conversion__lead",
        "tables": [
          "insights"
        ],
        "label": "Cost per Offline Leads (insights)",
        "description": "Cost per The number of lead events that were recorded by your offline events data and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_offline_conversion__lead)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_offline_conversion__purchase",
        "tables": [
          "insights"
        ],
        "label": "Cost per Offline Purchases (insights)",
        "description": "Cost per The number of purchase events that were recorded by your offline events data and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_offline_conversion__purchase)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_offsite_conversion__fb_pixel_add_payment_info",
        "tables": [
          "insights"
        ],
        "label": "Cost per Website Adds of Payment Info (insights)",
        "description": "Cost per The number of add payment info events tracked by the pixel on your website and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_offsite_conversion__fb_pixel_add_payment_info)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_offsite_conversion__fb_pixel_add_to_cart",
        "tables": [
          "insights"
        ],
        "label": "Cost per Website Adds to Cart (insights)",
        "description": "Cost per The number of add to cart events tracked by the pixel on your website and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_offsite_conversion__fb_pixel_add_to_cart)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_offsite_conversion__fb_pixel_add_to_wishlist",
        "tables": [
          "insights"
        ],
        "label": "Cost per Website Adds to Wishlist (insights)",
        "description": "Cost per The number of add to wishlist events tracked by the pixel on your website and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_offsite_conversion__fb_pixel_add_to_wishlist)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_offsite_conversion__fb_pixel_complete_registration",
        "tables": [
          "insights"
        ],
        "label": "Cost per Website Registrations Completed (insights)",
        "description": "Cost per The number of complete registration events tracked by the pixel on your website and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_offsite_conversion__fb_pixel_complete_registration)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_offsite_conversion__fb_pixel_initiate_checkout",
        "tables": [
          "insights"
        ],
        "label": "Cost per Website Checkouts Initiated (insights)",
        "description": "Cost per The number of initiate checkout events tracked by the pixel on your website and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_offsite_conversion__fb_pixel_initiate_checkout)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_offsite_conversion__fb_pixel_lead",
        "tables": [
          "insights"
        ],
        "label": "Cost per Website Leads (insights)",
        "description": "Cost per The number of lead events tracked by the pixel on your website and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_offsite_conversion__fb_pixel_lead)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_offsite_conversion__fb_pixel_purchase",
        "tables": [
          "insights"
        ],
        "label": "Cost per Website Purchases (insights)",
        "description": "Cost per The number of purchase events tracked by the pixel on your website and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_offsite_conversion__fb_pixel_purchase)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_offsite_conversion__fb_pixel_search",
        "tables": [
          "insights"
        ],
        "label": "Cost per Website Searches (insights)",
        "description": "Cost per The number of search events tracked by the pixel on your website and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_offsite_conversion__fb_pixel_search)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_offsite_conversion__fb_pixel_view_content",
        "tables": [
          "insights"
        ],
        "label": "Cost per Website Content Views (insights)",
        "description": "Cost per The number of view content events tracked by the pixel on your website and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_offsite_conversion__fb_pixel_view_content)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_onsite_conversion__add_to_cart",
        "tables": [
          "insights"
        ],
        "label": "Cost per On-Facebook Add to Cart (insights)",
        "description": "Cost per The number of add to cart actions within a Facebook-owned property (such as Pages or Messenger) and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_onsite_conversion__add_to_cart)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_onsite_conversion__lead_grouped",
        "tables": [
          "insights"
        ],
        "label": "Cost per On-Facebook Leads Grouped (insights)",
        "description": "Cost per The number of leads submitted on Facebook-owned property (including forms and Messenger) and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_onsite_conversion__lead_grouped)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_onsite_conversion__messaging_conversation_started_7d",
        "tables": [
          "insights"
        ],
        "label": "Cost per New Messaging Connections (insights)",
        "description": "Cost per The number of people your business added as messaging connections, attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_onsite_conversion__messaging_conversation_started_7d)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_onsite_conversion__purchase",
        "tables": [
          "insights"
        ],
        "label": "Cost per On-Facebook Purchases (insights)",
        "description": "Cost per The number of purchases made within a Facebook-owned property (such as Pages or Messenger) and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_onsite_conversion__purchase)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_onsite_conversion__view_content",
        "tables": [
          "insights"
        ],
        "label": "Cost per On-Facebook View Content (insights)",
        "description": "Cost per The number of product views within a Facebook-owned property (such as Pages or Messenger) and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_onsite_conversion__view_content)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_photo_view",
        "tables": [
          "insights"
        ],
        "label": "Cost per Photo Views (insights)",
        "description": "Cost per The number of views of photos on your Page or posts that are attributed to your ads. Photo views are counted when people click on photos to view them.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_photo_view)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_post",
        "tables": [
          "insights"
        ],
        "label": "Cost per Post Shares (insights)",
        "description": "Cost per The number of shares of your ads. People can share your ads or posts on their own or friends' Timelines, in groups and on their own Pages.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_post)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_post_reaction",
        "tables": [
          "insights"
        ],
        "label": "Cost per Post Reactions (insights)",
        "description": "Cost per The number of reactions on your ads. The reactions button on an ad allows people to share different reactions to its content: Like, Love, Haha, Wow, Sad or Angry.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_post_reaction)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_receive_offer",
        "tables": [
          "insights"
        ],
        "label": "Cost per Actions Receive Offer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_receive_offer)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_contact_total",
        "tables": [
          "insights"
        ],
        "label": "Cost per Contacts (insights)",
        "description": "Cost per The number of contact events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_contact_total)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_contact_website",
        "tables": [
          "insights"
        ],
        "label": "Cost per Website Contacts (insights)",
        "description": "Cost per The number of contact events that occurred on your website and are attributed to your ads, based on information received from your Facebook pixel.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_contact_website)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_donate_mobile_app",
        "tables": [
          "insights"
        ],
        "label": "Cost per Mobile App Donations (insights)",
        "description": "Cost per The number of donate events that occurred on your mobile app and are attributed to your ads, based on information received from your Facebook SDK.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_donate_mobile_app)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_donate_total",
        "tables": [
          "insights"
        ],
        "label": "Cost per Donations (insights)",
        "description": "Cost per The number of donate events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_donate_total)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_donate_website",
        "tables": [
          "insights"
        ],
        "label": "Cost per Website Donations (insights)",
        "description": "Cost per The number of donate events that occurred on your website and are attributed to your ads, based on information received from your Facebook pixel.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_donate_website)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_find_location_mobile_app",
        "tables": [
          "insights"
        ],
        "label": "Cost per Mobile App Location Searches (insights)",
        "description": "Cost per The number of find location events that occurred on your mobile app and are attributed to your ads, based on information received from your Facebook SDK.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_find_location_mobile_app)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_find_location_other",
        "tables": [
          "insights"
        ],
        "label": "Cost per Conversions Find Location Other (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_find_location_other)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_find_location_total",
        "tables": [
          "insights"
        ],
        "label": "Cost per Location Searches (insights)",
        "description": "Cost per The number of find location events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_find_location_total)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_find_location_website",
        "tables": [
          "insights"
        ],
        "label": "Cost per Website Location Searches (insights)",
        "description": "Cost per The number of find location events that occurred on your website and are attributed to your ads, based on information received from your Facebook pixel.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_find_location_website)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_schedule_mobile_app",
        "tables": [
          "insights"
        ],
        "label": "Cost per Mobile App Appointments Scheduled (insights)",
        "description": "Cost per The number of schedule events that occurred on your mobile app and are attributed to your ads, based on information received from your Facebook SDK.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_schedule_mobile_app)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_schedule_total",
        "tables": [
          "insights"
        ],
        "label": "Cost per Appointments Scheduled (insights)",
        "description": "Cost per The number of schedule events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_schedule_total)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_schedule_website",
        "tables": [
          "insights"
        ],
        "label": "Cost per Website Appointments Scheduled (insights)",
        "description": "Cost per The number of schedule events that occurred on your website and are attributed to your ads, based on information received from your Facebook pixel.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_schedule_website)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_start_trial_mobile_app",
        "tables": [
          "insights"
        ],
        "label": "Cost per Mobile App Trials Started (insights)",
        "description": "Cost per The number of start trial events that occurred on your mobile app and are attributed to your ads, based on information received from your Facebook SDK.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_start_trial_mobile_app)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_start_trial_total",
        "tables": [
          "insights"
        ],
        "label": "Cost per Trials Started (insights)",
        "description": "Cost per The number of start trial events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_start_trial_total)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_start_trial_website",
        "tables": [
          "insights"
        ],
        "label": "Cost per Website Trials Started (insights)",
        "description": "Cost per The number of start trial events that occurred on your website and are attributed to your ads, based on information received from your Facebook pixel.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_start_trial_website)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_submit_application_mobile_app",
        "tables": [
          "insights"
        ],
        "label": "Cost per Mobile App Applications Submitted (insights)",
        "description": "Cost per The number of submit application events that occurred on your mobile app and are attributed to your ads, based on information received from your Facebook SDK.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_submit_application_mobile_app)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_submit_application_offline",
        "tables": [
          "insights"
        ],
        "label": "Cost per Offline Applications Submitted (insights)",
        "description": "Cost per The number of submit application events that occurred offline and are attributed to your ads, based on information received from your offline event set.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_submit_application_offline)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_submit_application_total",
        "tables": [
          "insights"
        ],
        "label": "Cost per Applications Submitted (insights)",
        "description": "Cost per The number of submit application events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_submit_application_total)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_submit_application_website",
        "tables": [
          "insights"
        ],
        "label": "Cost per Website Applications Submitted (insights)",
        "description": "Cost per The number of submit application events that occurred on your website and are attributed to your ads, based on information received from your Facebook pixel.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_submit_application_website)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_subscribe_mobile_app",
        "tables": [
          "insights"
        ],
        "label": "Cost per Mobile App Subscriptions (insights)",
        "description": "Cost per The number of subscribe events that occurred on your mobile app and are attributed to your ads, based on information received from your Facebook SDK.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_subscribe_mobile_app)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_subscribe_total",
        "tables": [
          "insights"
        ],
        "label": "Cost per Subscriptions (insights)",
        "description": "Cost per The number of subscribe events attributed to your ads, based on information received from one or more of your connected Facebook Business Tools.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_subscribe_total)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_conversion_type_subscribe_website",
        "tables": [
          "insights"
        ],
        "label": "Cost per Website Subscriptions (insights)",
        "description": "Cost per The number of subscribe events that occurred on your website and are attributed to your ads, based on information received from your Facebook pixel.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(conversions_subscribe_website)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_checkin",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Check-Ins (insights)",
        "description": "Cost per The number of people with check-ins to your Facebook Page that are attributed to your ads. If your Page has a physical address associated with it, people can check in to your Page when they update their status in their Facebook News Feed or Timeline.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_checkin)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_comment",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Post Comments (insights)",
        "description": "Cost per The number of people with comments on your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_comment)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_complete_registration",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Registrations Completed (insights)",
        "description": "Cost per The estimated number of people who registered.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_complete_registration)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_initiate_checkout",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Checkouts Initiated (insights)",
        "description": "Cost per The estimated number of people who initiated checkouts.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_initiate_checkout)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_mobile_app_install",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Mobile App Installs (insights)",
        "description": "Cost per The number of people with installs of your mobile app that were recorded as app events and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_mobile_app_install)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_offline_conversion__add_to_cart",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Offline Adds to Cart (insights)",
        "description": "Cost per The number of people with add to cart events that were recorded by your offline events data and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_offline_conversion__add_to_cart)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_offline_conversion__complete_registration",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Offline Registrations Completed (insights)",
        "description": "Cost per The number of people with complete registration events that were recorded by your offline events data and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_offline_conversion__complete_registration)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_offline_conversion__lead",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Offline Leads (insights)",
        "description": "Cost per The number of people with lead events that were recorded by your offline events data and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_offline_conversion__lead)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_offline_conversion__purchase",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Offline Purchases (insights)",
        "description": "Cost per The number of people with purchase events that were recorded by your offline events data and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_offline_conversion__purchase)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_offsite_conversion",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Website Conversions (insights)",
        "description": "Cost per The number of unique people who with conversion events attributed to your ads (estimated)",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_offsite_conversion)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_offsite_conversion__fb_pixel_add_payment_info",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Website Adds of Payment Info (insights)",
        "description": "Cost per The number of people with add payment info events tracked by the pixel on your website and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_offsite_conversion__fb_pixel_add_payment_info)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_offsite_conversion__fb_pixel_add_to_cart",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Website Adds to Cart (insights)",
        "description": "Cost per The number of people with add to cart events tracked by the pixel on your website and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_offsite_conversion__fb_pixel_add_to_cart)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_offsite_conversion__fb_pixel_add_to_wishlist",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Website Adds to Wishlist (insights)",
        "description": "Cost per The number of people who performed add to wishlist events tracked by the pixel on your website and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_offsite_conversion__fb_pixel_add_to_wishlist)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_offsite_conversion__fb_pixel_complete_registration",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Website Registrations Completed (insights)",
        "description": "Cost per The number of people with complete registration events tracked by the pixel on your website and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_offsite_conversion__fb_pixel_complete_registration)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_offsite_conversion__fb_pixel_initiate_checkout",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Website Checkouts Initiated (insights)",
        "description": "Cost per The number of people who initiated checkout events tracked by the pixel on your website and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_offsite_conversion__fb_pixel_initiate_checkout)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_offsite_conversion__fb_pixel_lead",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Website Leads (insights)",
        "description": "Cost per The number of people with lead events tracked by the pixel on your website and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_offsite_conversion__fb_pixel_lead)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_offsite_conversion__fb_pixel_purchase",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Website Purchases (insights)",
        "description": "Cost per The number of people with purchase events tracked by the pixel on your website and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_offsite_conversion__fb_pixel_purchase)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_offsite_conversion__fb_pixel_search",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Website Searches (insights)",
        "description": "Cost per The number of people with search events tracked by the pixel on your website and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_offsite_conversion__fb_pixel_search)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_offsite_conversion__fb_pixel_view_content",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Website Content Views (insights)",
        "description": "Cost per The number of people with view content events tracked by the pixel on your website and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_offsite_conversion__fb_pixel_view_content)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_onsite_conversion__add_to_cart",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique On-Facebook Adds to Cart (insights)",
        "description": "Cost per The number of people with add to cart actions within a Facebook-owned property (such as Pages or Messenger) and attributed to your ads.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_onsite_conversion__add_to_cart)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_onsite_conversion__purchase",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique On-Facebook Purchases (insights)",
        "description": "Cost per The number of unique people who took this action attributed to your ads (estimated)",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_onsite_conversion__purchase)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_onsite_conversion__view_content",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique On-Facebook Content Views (insights)",
        "description": "Cost per The number of unique people who took this action attributed to your ads (estimated)",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_onsite_conversion__view_content)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_photo_view",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Photo Views (insights)",
        "description": "Cost per The number of unique people with views of photos on your Page or posts that are attributed to your ads. Photo views are counted when people click on photos to view them.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_photo_view)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_post_reaction",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Post Reactions (insights)",
        "description": "Cost per The number of unique people who took this action attributed to your ads (estimated)",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_post_reaction)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_unique_action_type_view_content",
        "tables": [
          "insights"
        ],
        "label": "Cost per Unique Content Views (insights)",
        "description": "Cost per The estimated number of people who viewed content.",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(unique_actions_view_content)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_1704571506322740",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - My Bahamas- Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_1704571506322740)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_1155127624634723",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Dunmore Town -Learn More - Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_1155127624634723)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_733165610472126",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Book Now JackRabbit - Check Avail (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_733165610472126)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2137059133047603",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Fly Away - Sign Me Up Bottom (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2137059133047603)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_602537386922739",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Island Hopping - Sign me up - Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_602537386922739)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2177443865857949",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Surfer's Beach - Learn More - Map (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2177443865857949)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_704095117071488",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT Learn To Dive Microsite Video Click On Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_704095117071488)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_1934280990199011",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Surfer's Beach - Video Click -Pop Up (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_1934280990199011)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_264368184220029",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Freeport - Sign me up - want to do this (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_264368184220029)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_276078569868097",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Chat - Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_276078569868097)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2527728033904914",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Call Now - ENG - All PGs (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2527728033904914)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_295605631393361",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - EAHG - Let's Go Quad (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_295605631393361)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_308854383052478",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Island Hopping- Learn More - Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_308854383052478)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2216230275255275",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Fly Away - Learn More Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2216230275255275)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_1925978120770625",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - The Nassau - Junkanoo  -Video Click -Pop up (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_1925978120770625)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_417876862120500",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Private Pilot - Credit Offer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_417876862120500)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2292348764364435",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Lady Di - Sign me up (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2292348764364435)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_621686911572968",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Nassau - Potter's Cay - Video Click (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_621686911572968)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2036895156425113",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT-  Fly Away - Learn More Quad (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2036895156425113)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_189944401914017",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Surfer's Beach - Sign me up - want to do (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_189944401914017)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_227299784589836",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Island Hopping - Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_227299784589836)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2216757545061634",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - EAHG - Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2216757545061634)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2129763843989530",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Romance - Weddings - Start Planning (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2129763843989530)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2129768620377874",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - The Nassau - Potters Cay - Video Click -Pop (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2129768620377874)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_340698663159730",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Your Island is Calling-Video Click -Pop up (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_340698663159730)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_322683788365199",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Fly Away - Pop Up Sign Up (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_322683788365199)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_249555402387154",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Nassau - Downtown Nassau - Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_249555402387154)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2808224075858909",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Fly Away - Video Click (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2808224075858909)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_691792534528085",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Dunmore Town - Learn More - Map (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_691792534528085)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_1792943570827571",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Island Hopping- Video Click - Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_1792943570827571)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_475229843231253",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Freeport - Quad - LetsGo (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_475229843231253)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_577137942788988",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Romance - Sandbar Wedding - Learn More Quad (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_577137942788988)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_282476335733017",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Lady Di - Video Click - Pop up (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_282476335733017)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_1544309682337615",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Freeport  - Learn More - Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_1544309682337615)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_451414888934452",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas ES - My Bahamas- Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_451414888934452)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_1887213581574677",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - PeopleToPeople - Signmeup - Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_1887213581574677)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_186692628696942",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT -  Lady Di - Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_186692628696942)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_655994004840488",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Hawks Nest Resort Offer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_655994004840488)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_202804570579792",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Things to do - Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_202804570579792)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_351101878984302",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Your Island is Calling - Sign me up -Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_351101878984302)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_388703368351925",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Fly Away - Video Click - Middle Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_388703368351925)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_1921107428182440",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Deals Packages - Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_1921107428182440)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_260788011173161",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - EAHG - Surfer's Beach - Learn More button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_260788011173161)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_774458992938855",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Fly Away - Sign Me Up Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_774458992938855)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_459740788177587",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Lady Di - Quad - LetsGo (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_459740788177587)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_674406113010620",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Island Hopping - Video Click (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_674406113010620)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_324566498096776",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Island Hopping- Learn More - Map (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_324566498096776)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_1102044609974998",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT- Bahamas ES - Alojamiento - Apply Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_1102044609974998)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_875637236206860",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Captain Bills Blue Hole - Video Click (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_875637236206860)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_209313473295860",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - The Nassau - Fish Fry - Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_209313473295860)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_344614159502336",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas ES -  Sign-up - Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_344614159502336)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_825150787688831",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Book Now - Button Header (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_825150787688831)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2274158352658115",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - EAHG - Learn More - Map (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2274158352658115)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_421537461762390",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Freeport Sign Me Up (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_421537461762390)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_661525557560422",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Place Property - Details Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_661525557560422)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_493018664539120",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Freeport - Sign me up - Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_493018664539120)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_552176125253272",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Freeport  - Video Click - Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_552176125253272)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_306657869906286",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT- Bahamas - Places to Stay - Apply Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_306657869906286)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_325642811559233",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - The Nassau - Potters Cay - Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_325642811559233)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2290486441278629",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas ES - Alojamiento - Detalles Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2290486441278629)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_271844723599318",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Lady Di - Video Click (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_271844723599318)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_343720156280559",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Romance - Sandbar Learn More (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_343720156280559)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2357226767692287",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Surfer's Beach - Sign Me Up (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2357226767692287)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_1979574775488783",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - EAHG -  Sign me up - want to do this (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_1979574775488783)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_1283424901820029",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Lady Di - Video Click (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_1283424901820029)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2002979046402399",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Surfer's Beach - Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2002979046402399)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_986730914832764",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - EAHG - SignMeUp - Floating (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_986730914832764)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_457193304854235",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Romance - Weddings - Start Planning Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_457193304854235)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_294826221289601",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - PeopleToPeople - LetsDoThisButton (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_294826221289601)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_272051763966817",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT Zoom Background Video Downloads (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_272051763966817)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_342064999849248",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Instant Credit Offer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_342064999849248)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_335623663786071",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Island Hopping - Sign Me Up (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_335623663786071)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_514174672345644",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Dunmore Town - Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_514174672345644)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_1979175705712961",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Island Hopping- Sign me up - Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_1979175705712961)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_1961214207510842",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas -  Sign-up - Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_1961214207510842)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2008887032571050",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas ES -  Book Now JackRabbit - Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2008887032571050)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_454010088409434",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - EAHG - Learn More button - Dunmore Town (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_454010088409434)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2251236645132614",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Flamingo Bay Offer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2251236645132614)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_330434104176119",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT-Nassau-DowntownNassau-SignMeUp-Want To Do (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_330434104176119)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2146080192271392",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Lady Di - Learn More - Map (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2146080192271392)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_813390815720613",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Romance - Sandbar Wedding -Sign Me Up Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_813390815720613)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_395851140993700",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas ES - Chat - Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_395851140993700)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_187378498863143",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Nassau - PeopleToPeople-Learn More-Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_187378498863143)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_665282154271805",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT Androsia Video Clicks (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_665282154271805)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_1127343420784108",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Book Now JackRabbit - Room Only (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_1127343420784108)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_515633572206173",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Freeport Island - HomePage (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_515633572206173)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2185052521508860",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - PeopleToPeople - Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2185052521508860)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_286307548678197",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - The Nassau - Junkanoo - Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_286307548678197)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_1063798917130501",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Book Now Center Search- Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_1063798917130501)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_561715047699171",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Surfer's Beach - Video Click (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_561715047699171)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_274035510071843",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas Aviation -  Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_274035510071843)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_183681399597738",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - CaptainBillsBlueHole - Sign Up (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_183681399597738)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_1828142407299723",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Freeport - Video Click (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_1828142407299723)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_310343512995627",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Lady Di Video Click (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_310343512995627)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_515149729003789",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Lady Di - Sign me up - want to do this (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_515149729003789)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_269548837169100",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT-Lady Di-Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_269548837169100)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_1120243228181011",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Staniel Cay Yacht Offer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_1120243228181011)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_322149605268401",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Nassau - PeopleToPeople - Video Click - Pop (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_322149605268401)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_861573497375367",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Surfer's Beach - Video Click (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_861573497375367)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2245660908862320",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Romance - Sandbar - Sign Up On Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2245660908862320)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_583652652126524",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - EAHG -  Sign me up - want to do this (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_583652652126524)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_414780105701373",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Place Property - Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_414780105701373)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_349275069035054",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Your Island Is Calling - Learn More (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_349275069035054)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_499925013788284",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas -  Book Now JackRabbit - Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_499925013788284)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_646588529116893",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Your Island Is Calling - Video Click (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_646588529116893)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2439538346290612",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Island Hopping- Learn More - Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2439538346290612)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_300372737515986",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Lady Di - Video Click (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_300372737515986)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_669362196839776",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - EAHG - Learn More (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_669362196839776)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_361476987724789",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - EAHG - Learn More Button - Lady Di (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_361476987724789)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_540425656420444",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Surfer's Beach - Sign me up - Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_540425656420444)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_503890750051399",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Nassau - Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_503890750051399)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2267858140150487",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas ES - Book Now Center Search - But (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2267858140150487)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_982579991921425",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Islands - Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_982579991921425)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_313068732971989",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas ES - Como llegar - Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_313068732971989)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_346707172551098",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - IslandHopping - Quad - LetsGo (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_346707172551098)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2366166583705378",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - The Nassau Overview - MicroStory Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2366166583705378)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_412575309587822",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - GMV Freeport - Learn More (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_412575309587822)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_440321039895909",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Nassau - Junkanoo - Video Click (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_440321039895909)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_351077848976337",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Dunmore Town - Sign me up - want to do this (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_351077848976337)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2134331226639526",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Place to Stay - Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2134331226639526)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_177367529881382",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT-The Nassau - Potters Cay -Sign me up - Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_177367529881382)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_454869038610052",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - EAHG - Sign me up (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_454869038610052)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_599853090704715",
        "tables": [
          "insights"
        ],
        "label": "Cost per Virtual Shoot Out Getaway Submission (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_599853090704715)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_293659112022146",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT Fly Fishing Video Click (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_293659112022146)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2235141106771888",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Your Island is Calling - Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2235141106771888)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_339960033356341",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - GMV Freeport - Grab Deal (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_339960033356341)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_251197602222603",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Island Hopping- Sign me up - want to do (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_251197602222603)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_884341045110219",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas -  Explore - Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_884341045110219)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_805907816466460",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas Aviation -  Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_805907816466460)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_451968945341708",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Fly Away - Video Click - Hero Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_451968945341708)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_494253784419476",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Lady Di - Sign me up - Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_494253784419476)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2146000529058575",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - EAHG  - Learn More button - Island Hopping (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2146000529058575)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_679783609073917",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Nassau - PeopleToPeople- Video Click - Foot (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_679783609073917)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_344059672995087",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Junkanoo  - Learn More - Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_344059672995087)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_291205904761266",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Search - Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_291205904761266)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_220283521987847",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - All Visitors - Page (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_220283521987847)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_184857175759548",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Dunmore Town - Sign me up - Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_184857175759548)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_877026162683476",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Nassau - People To People - Video Click (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_877026162683476)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_720524698318249",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - EAHG - Sign me up - Footer (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_720524698318249)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_1876771299296213",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Book Now JackRabbit - Check Avail (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_1876771299296213)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_408428539726138",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Fly Away- Play Lenny Kravitz Pop Up Video (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_408428539726138)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_673810210063799",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT Zoom Image Downloads (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_673810210063799)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_355779488491451",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Island Hopping- Video Click - Pop up (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_355779488491451)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_430509601088989",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas ES - Reserva ahora - Button Header (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_430509601088989)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2208070286079834",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT -  Island Hopping- Video Click (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2208070286079834)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_3281828215176831",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas ES - Book Now JackRabbit - Check Av (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_3281828215176831)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_275354413197622",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Bahamas - Get Here - Button (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_275354413197622)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_359310344957057",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT - Romance - Sandbar - Connect w/A Specialist (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_359310344957057)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      },
      {
        "name": "cost_per_action_type_2122231781362370",
        "tables": [
          "insights"
        ],
        "label": "Cost per BMOT-Nassau-PeopleToPeople-Sign Me Up - Want To (insights)",
        "description": "Cost per ",
        "dataType": "NUMBER",
        "formula": "SUM(spend)/SUM(actions_2122231781362370)",
        "semantics": {
          "conceptType": "METRIC",
          "semanticGroup": "CURRENCY",
          "semanticType": "CURRENCY_USD"
        }
      }
    ];
  }

  async getData(
    connector: string,
    connectorApiType: string,
    organizationId: string,
    accountId: string,
    config: any,
    fields: string[],
    filters: ReportFilter,
    dateRange,
    options: ReportOptions) {

    console.log(connector, connectorApiType, organizationId, accountId, config, fields, filters, dateRange, options);
  }

  async addReportData(
    reportId: string, sheetName: string, cellName: string, isAddHeader: boolean,
    connector: string, connectorApiType: string, organizationId: string, accountId: string,
    config: any, fields: string[], fieldNames: string[], filters: ReportFilter, dateRange: DateRange, options: ReportOptions) {

    return {
      isError: false,
      message: 'mock'
    };
  }

  async isAdminUser(): Promise<boolean> {
    return false;
  }

  async getUserEmail(): Promise<string> {
    return 'Mock';
  }

  async getSpreadsheetTimeZone(): Promise<string> {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  }
  
  async getDocumentUrl(): Promise<string> {
    return 'Mock';
  }

  async getDocumentProperties(): Promise<string> {
    return 'Mock';
  }

  async getAppsScriptVersion(): Promise<string> {
    return 'Mock';
  }

  async bugReport(endpoint: string, token: string, ticketData: any): Promise<any> {
    return { 'id': 1 };
  }
}
