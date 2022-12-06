# Microsoft Types

The Microsoft API uses WSDL files to list available methods.
To have easy TypeScript support, we use a tool to convert them to TypeScript interfaces.

## How to update

```
wget "https://clientcenter.api.bingads.microsoft.com/Api/CustomerManagement/v13/CustomerManagementService.svc?singleWsdl" -O CustomerManagementService.wsdl
npx -y wsdl-tsclient src/api/types/CustomerManagementService.wsdl -o src/api/types

wget "https://api.bingads.microsoft.com/Api/Advertiser/Reporting/v13/ReportingService.svc?singleWsdl" -O ReportingService.wsdl
npx -y wsdl-tsclient src/api/types/ReportingService.wsdl -o src/api/types

wget "https://adinsight.api.bingads.microsoft.com/Api/Advertiser/AdInsight/v13/AdInsightService.svc?singleWsdl" -O AdInsightService.wsdl
npx -y wsdl-tsclient src/api/types/AdInsightService.wsdl -o src/api/types
```
