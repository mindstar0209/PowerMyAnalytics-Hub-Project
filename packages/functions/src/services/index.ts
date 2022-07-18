import {NotificationsService} from './notifications/notifications.service';
import {OrganizationsService} from './organizations/organizations.service';
import {EmailsService} from './emails.service';
import {AccountsService} from './accounts.service';
import {SubscriptionsServiceConfig} from '../config/zoho';
import {SubscriptionsService} from './subscriptions/zoho.service';
import {DatabaseServiceConfig} from '../config/sql-database';
import {SQLDatabaseService} from './sql-database/sql-database.service';
import {SystemLogsService} from './system-logs/system-logs.service';
import {ExportsService} from './exports.service';

export const subscriptionService = new SubscriptionsService(SubscriptionsServiceConfig);
export const notificationsService = new NotificationsService();
export const organizationsService = new OrganizationsService();
export const emailsService = new EmailsService();
export const accountsService = new AccountsService();
export const exportsService = new ExportsService();

SQLDatabaseService.init(organizationsService, notificationsService);
export const sql = new SQLDatabaseService(DatabaseServiceConfig);
SystemLogsService.init(sql);

subscriptionService.init(organizationsService);
notificationsService.init(organizationsService);
organizationsService.init(notificationsService, subscriptionService);
emailsService.init(notificationsService, organizationsService, accountsService);
accountsService.init(organizationsService);
