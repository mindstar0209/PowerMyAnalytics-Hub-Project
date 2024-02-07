import {AppleSearchAdsBaseDimensionsReport} from './base_dimensions.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class AppleSearchAdsAdGroupsDimensionsReport extends AppleSearchAdsBaseDimensionsReport {
  type = 'adgroups_dimensions';
  path = 'adgroups/find';

  buildData(res: DataResponse): any {
    return res.map(datum => {
      if (datum.targetingDimensions.age) {
        const {minAge, maxAge} = datum.targetingDimensions.age.included[0];
        if (minAge && maxAge) {
          datum.age = minAge && maxAge ? `${minAge}-${maxAge}` : minAge || maxAge;
        }
      }
      datum.adGroupId = datum.id;
      datum.adGroupName = datum.name;
      datum.gender = datum.targetingDimensions.gender?.included.join(',');
      datum.country = datum.targetingDimensions.country?.included.join(',');
      datum.deviceClass = datum.targetingDimensions.deviceClass?.included.join(',');
      datum.appDownloaders_included = datum.targetingDimensions.appDownloaders?.included.join(',');
      datum.appDownloaders_excluded = datum.targetingDimensions.appDownloaders?.excluded.join(',');
      datum.servingStateReasons = datum.servingStateReasons?.join(',');
      datum.automatedKeywordsOptIn = datum.automatedKeywordsOptIn ? 1 : 0;
      delete datum.id;
      delete datum.name;
      delete datum.targetingDimensions.age;
      delete datum.targetingDimensions.gender;
      delete datum.targetingDimensions.country;
      delete datum.targetingDimensions.deviceClass;
      delete datum.targetingDimensions.appDownloaders;
      return {...datum};
    });
  }
}
