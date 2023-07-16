import {Component, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {
  GetNotificationsAll,
  GetNotificationsByType,
  GetNotificationsByTypeForOrganization,
  GetNotificationsByTypeForUser,
  MarkNotificationsAsRead,
  PatchNotificationStatus,
} from '@store/notifications/notifications.actions';
import {NotificationsStateModel} from '@store/notifications/notifications.state';
import {combineLatest, Observable} from 'rxjs';
import {distinctUntilChanged, filter, takeUntil, tap} from 'rxjs/operators';
import {NotificationAction, NotificationModel, NotificationType} from '@pma/shared/types/notification';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {flatten} from '@pma/shared/utils/flatten/flatten';
import {Router} from '@angular/router';
import {MatTableDataSource} from '@angular/material/table';
import {MatPaginator} from '@angular/material/paginator';
import {MatSort} from '@angular/material/sort';
import {OrganizationsState} from '@core/store/organizations/organizations.state';
import {OrganizationModel} from '@pma/shared/types/organization';
import {ProvidersStateModel} from '@core/store/providers/providers.state';
import {UserModel} from '@pma/shared/types/user';

@Component({
  selector: 'app-notifications-list',
  templateUrl: './notifications-list.component.html',
  styleUrls: ['./notifications-list.component.scss'],
})
export class NotificationsListComponent extends BaseComponent implements OnInit, OnDestroy {
  @Select(state => state.notifications) notificationsState$: Observable<NotificationsStateModel>;
  @Select(state => state.connectorsProviders) providersState$: Observable<ProvidersStateModel>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  organizationId: string;
  user: UserModel;

  @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  @ViewChild(MatSort, {static: false}) sort: MatSort;

  notifications: NotificationModel[] = [];
  notificationsFiltered: NotificationModel[] = [];

  displayedColumns: string[] = ['content', 'type', 'timestamp', 'actions'];
  dataSource: MatTableDataSource<NotificationModel>;

  filterSearch = '';
  filterType = 'all';
  notificationGroups = [];

  constructor(private store: Store, private router: Router) {
    super();

    // Define notification groups
    this.notificationGroups = [
      {
        id: 'all',
        label: '-- ALL --',
      },
      {
        id: 'generic',
        label: 'General',
        types: ['generic'],
      },
      {
        id: 'membership',
        label: 'Hub Membership',
        types: ['invitation', 'invitationAcceptance', 'invitationDismissal', 'removal'],
      },
      {
        id: 'error',
        label: 'Errors',
        types: ['accountTokenExpired', 'sqlConnectionInvalid'],
      },
    ];
  }

  ngOnInit(): void {
    // Get current user
    this.user$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((user: UserModel) => {
          this.user = user;
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Get organization
    this.organization$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((organization: OrganizationModel) => {
          this.organizationId = organization.id;
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    combineLatest([this.notificationsState$, this.providersState$])
      .pipe(
        filter(([notificationState, providersState]: [NotificationsStateModel, ProvidersStateModel]) =>
          Boolean(
            notificationState && notificationState.isInitialized && providersState && providersState.isInitialized
          )
        ),
        tap(([notificationState, providersState]: [NotificationsStateModel, ProvidersStateModel]) => {
          this.notifications = [];
          const accountsExpired = new Set<string>();

          notificationState.collection.forEach(notification => {
            // Include only most recent instance of each AccountTokenExpired notification
            if (notification.type === NotificationType.AccountTokenExpired) {
              if (!accountsExpired.has(notification.accountId)) {
                accountsExpired.add(notification.accountId);
              } else {
                return;
              }
            }

            // Add missing provider title to AccountTokenExpired notification
            if (
              notification.type === NotificationType.AccountTokenExpired &&
              typeof notification.provider === 'string'
            ) {
              const providerType = notification.provider as string;
              const provider = providersState.collection.find(p => p.type === providerType);

              const notificationAmended = Object.assign({}, notification);
              notificationAmended.provider = {
                type: notification.provider,
                title: provider ? provider.title : notification.provider,
              };

              this.notifications.push(notificationAmended);
            } else {
              this.notifications.push(notification);
            }
          });

          // console.log('Notifications:', this.notifications);
          this.updateDataSource();
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  ngOnDestroy() {
    this.store.dispatch(MarkNotificationsAsRead);
  }

  getNotificationsByType() {
    const notificationTypeInfo = this.notificationGroups.find(n => n.id === this.filterType);
    const notificationTypeValues = notificationTypeInfo ? notificationTypeInfo.types : [];

    if (this.filterType === 'all') {
      // Any type of notification to either the user or organization
      this.store.dispatch(new GetNotificationsAll(this.user.uid, this.organizationId));
    } else if (this.filterType === 'membership') {
      // Membership notifications to the user
      this.store.dispatch(new GetNotificationsByTypeForUser(this.user.uid, notificationTypeValues));
    } else if (this.filterType === 'error') {
      // Error notifications to the organization
      this.store.dispatch(new GetNotificationsByTypeForOrganization(this.organizationId, notificationTypeValues));
    } else {
      // A single type of notification to either the user or organization
      this.store.dispatch(
        new GetNotificationsByType(
          this.user.uid,
          this.organizationId,
          notificationTypeValues.length > 0 ? notificationTypeValues[0] : ''
        )
      );
    }
  }

  updateDataSource() {
    this.filterNotifications();

    this.dataSource = new MatTableDataSource(this.notificationsFiltered);
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.dataSource.sortingDataAccessor = this.getSortingDataAccessor();
  }

  filterNotifications() {
    // Filter on type and content
    const filterSearchClean = this.filterSearch.toLowerCase();
    const notificationTypeInfo = this.notificationGroups.find(n => n.id === this.filterType);
    const notificationTypeValues = notificationTypeInfo ? notificationTypeInfo.types : [];

    this.notificationsFiltered = this.notifications.filter(
      n =>
        (this.filterType === 'all' || notificationTypeValues.indexOf(n.type) > -1) &&
        (this.filterSearch === '' ||
          (n.type === NotificationType.AccountTokenExpired &&
            (n.name.toLowerCase().indexOf(filterSearchClean) !== -1 ||
              this.flatten(n).provider_title.toLowerCase().indexOf(filterSearchClean) !== -1)) ||
          (n.type === NotificationType.LookerStudioTemplateError &&
            this.flatten(n).connector_title.toLowerCase().indexOf(filterSearchClean) !== -1) ||
          (n.type === NotificationType.Generic &&
            this.flatten(n).message.toLowerCase().indexOf(filterSearchClean) !== -1))
    );
  }

  private getSortingDataAccessor() {
    return (notification: NotificationModel, sortHeaderId: string) => {
      switch (sortHeaderId) {
        case 'id':
          return notification.id;
        case 'content':
          return notification.id; // Sorting on content depends on translation
        case 'type':
          return notification.type;
        case 'timestamp':
          return notification.createdAt.toISOString();
        default:
          return notification.type;
      }
    };
  }

  async dispatch(notification: NotificationModel, action: NotificationAction, actionCustom: any) {
    this.store.dispatch(new PatchNotificationStatus(notification, action));

    if (action === NotificationAction.View) {
      const organizationId = this.store.snapshot().organizations.selectedId;

      if (notification.type === NotificationType.AccountTokenExpired) {
        await this.router.navigate(['organizations', organizationId, 'sources'], {
          queryParams: {
            notification: notification.name,
            accountId: notification.accountId ? notification.accountId : null,
          },
        });
      }

      // Handle custom actions
      if (actionCustom && actionCustom.type) {
        // Handle routing in the hub or to an external URL
        if (
          actionCustom.type === 'route' &&
          actionCustom.route &&
          Array.isArray(actionCustom.route) &&
          actionCustom.route.length > 0
        ) {
          // Handle route in current organization or outside of organization
          let route;

          if (actionCustom.route[0] === 'organizations' && actionCustom.route.length > 1) {
            route = ['organizations', organizationId].concat(actionCustom.route.slice(1));
          } else if (actionCustom.route[0] !== 'organizations') {
            route = actionCustom.route;
          }

          if (route) {
            await this.router.navigate(route);
          }
        } else if (actionCustom.type === 'url' && actionCustom.url) {
          // Handle route to an external URL
          window.open('https://' + actionCustom.url, '_blank');
        }
      }
    }
  }

  flatten(notification: NotificationModel): Dictionary {
    return flatten(notification);
  }

  viewAll() {}
}
