import {ChangeDetectionStrategy, Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable} from 'rxjs';
import {filter, tap} from 'rxjs/operators';
import {flatten} from '@pma/shared/utils/flatten/flatten';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {Router} from '@angular/router';
import {NotificationAction, NotificationModel, NotificationType} from '@pma/shared/types/notification';
import {OrganizationsState} from '@core/store/organizations/organizations.state';
import {OrganizationModel, OrganizationModelConnection} from '@pma/shared/types/organization';
import {ProvidersStateModel} from '@core/store/providers/providers.state';

@Component({
  selector: 'app-banner',
  templateUrl: './banner.component.html',
  styleUrls: ['./banner.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BannerComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.connectorsProviders) providersState$: Observable<ProvidersStateModel>;
  banner$: Observable<any>;

  bannerNotifications: NotificationModel[] = [];
  bannerNotification: NotificationModel;
  bannerNotificationIndex = 0;

  constructor(private store: Store, private router: Router) {
  }

  ngOnInit() {
    // Create banner notifications for current organization
    this.banner$ = combineLatest([this.organization$, this.providersState$]).pipe(
      filter(([organization, providersState]) => Boolean(organization && providersState && providersState.isInitialized)),
      tap(([organization, providersState]) => {
        this.bannerNotifications = [];
        this.bannerNotification = null;

        // Add notification for invalid SQL connection
        if (organization.sqlDatabase && organization.sqlDatabase.status && !organization.sqlDatabase.status.isValid) {
          const notificationSql = {
            type: NotificationType.SqlConnectionInvalid,
            host: organization.sqlDatabase.host,
            database: organization.sqlDatabase.database,
            actions: [{value: 'view', primary: true}]
          } as NotificationModel;

          this.bannerNotifications.push(notificationSql);
        }

        // Add notifications for connections with expired token
        Array.from(organization.connections.values() as OrganizationModelConnection[])
          .filter(c => c.data.isTokenValid !== undefined && !c.data.isTokenValid)
          .forEach(connection => {
            const provider = (providersState as ProvidersStateModel).collection.find(p => p.type === connection.type);
            if (provider) {
              this.bannerNotifications.push({
                type: NotificationType.AccountTokenExpired,
                name: connection.data.displayName,
                provider: {
                  type: provider.type,
                  title: provider.title
                },
                accountId: connection.id,
                actions: [{value: 'view', primary: true}]
              } as NotificationModel);
            }
          });

        // Show first notification
        if (this.bannerNotifications.length > 0) {
          this.bannerNotificationIndex = 0;
          this.bannerNotification = this.bannerNotifications[this.bannerNotificationIndex];
        }
      })
    );
  }

  async dispatch(notification: NotificationModel, action: NotificationAction) {
    // Handle notificaton action
    if (notification.type === NotificationType.AccountTokenExpired) {
      if (action === NotificationAction.View) {
        // Navigate to Sources page with unique query params in order to refresh the Sources page
        const organizationId = this.store.snapshot().organizations.selectedId;
        await this.router.navigate(['organizations', organizationId, 'sources'], {
          queryParams: {
            notification: notification.name,
            accountId: notification.accountId ? notification.accountId : null,
            id: Math.floor(Math.random() * 10000)
          }
        });
      }
    } else if (notification.type === NotificationType.SqlConnectionInvalid) {
      if (action === NotificationAction.View) {
        const organizationId = this.store.snapshot().organizations.selectedId;
        await this.router.navigate(['organizations', organizationId, 'integrations', 'sql']);
      }
    }
  }

  flatten(notification: NotificationModel): Dictionary {
    const flattened = flatten(notification);

    // Truncate name when it is a string that is too long
    const maxLengthName = 30;
    if (flattened.name && typeof (flattened.name) === 'string' && flattened.name.length > maxLengthName) {
      flattened.name = flattened.name.substr(0, maxLengthName) + '...';
    }

    return flattened;
  }

  bannerNavigate(isNext: boolean) {
    if (isNext) {
      this.bannerNotificationIndex++;
    } else {
      this.bannerNotificationIndex--;
    }

    this.bannerNotification = this.bannerNotifications[this.bannerNotificationIndex];
  }
}
