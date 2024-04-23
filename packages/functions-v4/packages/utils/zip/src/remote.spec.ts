import {setupFirebaseTestEnvironment, uploadTestFile} from '@pma-functions/core/src/firebase.extend-spec';
import {RemoteUnZipper} from './remote';

describe('RemoteUnZipper', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  it('should load large zip csv file', async () => {
    const downloadUrl = await uploadTestFile(testEnvironment.bucket, 'tests-assets/bing-csv.zip');

    const unzipper = new RemoteUnZipper(downloadUrl);
    // File starts with a header explaining the report parameters
    // and ends with a footer with an empty line, copyright and another empty line
    let fileContent: any = await unzipper.load();
    fileContent = fileContent.replace(/\r\n/g, '\n').split('\n').slice(10, -3);

    expect(fileContent[0]).toEqual(
      '"TimePeriod","CampaignId","AdGroupId","AdId","KeywordId","DestinationUrl","BidMatchType","DeliveredMatchType","Impressions","Clicks","Spend","AveragePosition","SearchQuery","ConversionsQualified","Language","Network","TopVsOther","DeviceType","DeviceOS","Assists","Revenue","CustomerId","CustomerName"'
    );
    expect(fileContent[fileContent.length - 1]).toEqual(
      '"2023-05-28","506014340","1276533989039183","79783514792919","79783897535390","","Broad","Broad","1","0","0.00","0.00","who makes mg550 golf clubs","0.00","English","Microsoft sites and select traffic","Microsoft sites and select traffic - other","Smartphone","Android","0","0.00","10792","Callaway Golf"'
    );

    expect(fileContent.length).toEqual(830_486);
  }, 30_000);

  it('should load large gz file', async () => {
    const downloadUrl = await uploadTestFile(testEnvironment.bucket, 'tests-assets/large-amazon-report-example.gz');

    const unzipper = new RemoteUnZipper(downloadUrl, 'gz');
    const txtContent = await unzipper.load();
    const content = JSON.parse(txtContent as string);

    expect(content.length).toEqual(383_580);
  }, 30_000);
});
