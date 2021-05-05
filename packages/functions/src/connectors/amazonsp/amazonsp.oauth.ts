/** Example of using the new Amazon SellingPartner API node library **/
// const SellingPartnerAPI = require('amazon-sp-api');
//
// async userMarketplaces(token: Token) {
//   const marketplacesReq: DataResponse = await this.request(token, 'getMarketplaceParticipations');
//   const marketplacesRes = marketplacesReq.data;
//
//   return subsetFields(marketplacesRes.map((m: any) => m.marketplace.id), Object.keys(amazonMWSMarketplaces));
// }
//
// async request(token: oauth2.Token, type: string, otherParams: any = {}): Promise<DataResponse> {
//   const amazonSPClient: any = new SellingPartnerAPI({
//     region: amazonMWSMarketplaces[token.marketplace].region,
//     refresh_token: token.refresh_token,
//     access_token: token.access_token,
//     role_credentials: SellingPartnerAPI.role_credentials,
//     credentials: {
//       SELLING_PARTNER_APP_CLIENT_ID: this.config.clientId,
//       SELLING_PARTNER_APP_CLIENT_SECRET: this.config.clientSecret,
//       AWS_ACCESS_KEY_ID: this.config.aws_access_key_id,
//       AWS_SECRET_ACCESS_KEY: this.config.aws_secret_access_key,
//       AWS_SELLING_PARTNER_ROLE: this.config.aws_selling_partner_role
//     },
//     options: {
//       auto_request_tokens: false
//     }
//   });
//   await amazonSPClient.refreshRoleCredentials();
//
//   console.info('requesting Amazon SP', token, type, otherParams);
//
//   let json;
//   try {
//     json = await amazonSPClient.callAPI({
//       operation: type
//     });
//     console.log(json); // TODO remove
//   } catch (e) {
//     console.log(e);
//   }
//
//   return new DataResponse(json);
// }

