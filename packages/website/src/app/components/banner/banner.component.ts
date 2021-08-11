import {ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable} from 'rxjs';
import {filter, map, tap} from 'rxjs/operators';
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
    // Create "notifications" for connections that have an expired token
    this.banner$ = combineLatest([this.organization$, this.providersState$]).pipe(
      filter(([organization, providersState]) => Boolean(organization && providersState.isInitialized)),
      map(([organization, providersState]) => [Array.from(organization.connections.values()), providersState]),
      map(([connections, providersState]) => [(connections as OrganizationModelConnection[]).filter(c => c.data.isTokenValid !== undefined && !c.data.isTokenValid), providersState]),
      tap(([connections, providersState]) => {
        // console.log('Connections with token expired:', connections, providersState);
        this.bannerNotifications = [];
        this.bannerNotification = null;

        (connections as OrganizationModelConnection[]).forEach(connection => {
          const provider = (providersState as ProvidersStateModel).collection.find(p => p.type === connection.type);
          if (provider) {
            this.bannerNotifications.push({
              type: NotificationType.AccountTokenExpired,
              name: connection.data.displayName,
              provider: {
                type: provider.type,
                title: provider.title
              },
              actions: [{value: 'view', primary: true}]
            } as NotificationModel);
          }
        });
        // console.log('Banner notifications:', this.bannerNotifications);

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
        const organizationId = this.store.snapshot().organizations.selectedId;

        // Force the router to reload the Sources page
        this.router.navigateByUrl('/', {skipLocationChange: true}).then(() =>
          this.router.navigate(['organizations', organizationId, 'sources'], {
            queryParams: {
              provider: notification.provider.type
            }
          })
        );

        /*
        await this.router.navigate(['organizations', organizationId, 'sources'], {
          queryParams: {
            provider: notification.provider.type
          }
        });
        */
      }
    }
  }

  flatten(notification: NotificationModel): Dictionary {
    const flattened = flatten(notification);

     // Truncate name when it is a string that is too long
    const maxLengthName = 30;
    if (flattened.name && typeof(flattened.name) === 'string' && flattened.name.length > maxLengthName) {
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
