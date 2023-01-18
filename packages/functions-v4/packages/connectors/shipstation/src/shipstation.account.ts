import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export interface ShipStationAccount extends ProviderAccountDocument {
  stores?: Dictionary;
}

// export type ShipStationAccount = ProviderAccountDocument;
