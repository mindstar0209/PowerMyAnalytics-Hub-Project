import {NotificationsService} from './notifications/notifications.service';
// import {OrganizationsService} from './organizations/organizations.service';
// import {EmailsService} from './emails.service';
// import {AccountsService} from './accounts.service';
// import {SubscriptionsServiceConfig} from '../config/zoho';
// import {SubscriptionsService} from './subscriptions/zoho.service';
// import {DatabaseServiceConfig} from '../../../functions-v4/packages/core/src/services/sql-database.config/sql-database';
//
// export const subscriptionService = new SubscriptionsService(SubscriptionsServiceConfig);

import {SystemLogsService} from './system-logs/system-logs.service';
import {DatabaseService} from '@pma-functions/database/src/database.service';
import {DatabaseServiceConfig} from '@pma-functions/database/src/database.config';
import {LogsService} from '@pma-functions/logs/src/logs.service';
import {OrganizationsService} from './organizations/organizations.service';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {AccountsService} from './accounts/accounts.service';
import {TempService} from './temp/temp.service';

export const organizationsService = new OrganizationsService();
// export const emailsService = new EmailsService();
export const accountsService = new AccountsService();
export const notificationsService = new NotificationsService();

// DatabaseService.init(organizationsService, logsService);

export const sql = new DatabaseService(DatabaseServiceConfig);
SystemLogsService.init(sql);
accountsService.init(organizationsService);

export function servicesInitFirebase(firestore: FirebaseFirestore) {
  organizationsService.initFirebase(firestore);
  accountsService.initFirebase(firestore);
  notificationsService.initFirebase(firestore);
  LogsService.initFirebase(firestore);
  TempService.initFirebase(firestore);
}

// subscriptionService.init(organizationsService);
// organizationsService.init(notificationsService, subscriptionService);
// emailsService.init(notificationsService, organizationsService, accountsService);
// accountsService.init(organizationsService);
