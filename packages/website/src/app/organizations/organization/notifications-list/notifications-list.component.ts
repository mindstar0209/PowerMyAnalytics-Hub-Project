import {Component, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {MarkNotificationsAsRead, PatchNotificationStatus} from '@store/notifications/notifications.actions';
import {NotificationsStateModel} from '@store/notifications/notifications.state';
import {combineLatest, Observable} from 'rxjs';
import {filter, takeUntil, tap} from 'rxjs/operators';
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

@Component({
  selector: 'app-notifications-list',
  templateUrl: './notifications-list.component.html',
  styleUrls: ['./notifications-list.component.scss']
})
export class NotificationsListComponent extends BaseComponent implements OnInit, OnDestroy {
  @Select(state => state.notifications) notificationsState$: Observable<NotificationsStateModel>;
  @Select(state => state.connectorsProviders) providersState$: Observable<ProvidersStateModel>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  @ViewChild(MatSort, {static: false}) sort: MatSort;

  notifications: NotificationModel[] = [];
  notificationsFiltered: NotificationModel[] = [];

  displayedColumns: string[] = ['content', 'type', 'timestamp', 'actions'];
  dataSource: MatTableDataSource<NotificationModel>;

  filterSearch = '';
  filterType = 'all';

  notificationTypes = [];
  notificationTypesFriendly = {
    Generic: 'General',
    Announcement: 'Announcement',
    Invitation: 'Organization invitation sent',
    InvitationAcceptance: 'Organization invitation accepted',
    InvitationDismissal: 'Organization invitation dismissed',
    Removal: 'Organization removal',
    AccountTokenExpired: 'Data source error',
    SqlConnectionInvalid: 'SQL connection error',
    DataStudioTemplateError: 'Template problem'
  };

  constructor(private store: Store, private router: Router) {
    super();

    // Build set of notificaton types, filtering out unwanted types
    (Object.keys(NotificationType) as Array<keyof typeof NotificationType>)
      .filter(k => k !== 'DataStudioTemplateError')
      .map(k => {
        return this.notificationTypes.push({
          id: k,
          label: this.notificationTypesFriendly[k]
        });
      });

    this.notificationTypes.unshift({
      id: 'all',
      label: '-- ALL --'
    });
  }

  ngOnInit(): void {
    combineLatest([this.notificationsState$, this.providersState$]).pipe(
      filter(([notificationState, providersState]: [NotificationsStateModel, ProvidersStateModel]) => Boolean(notificationState && notificationState.isInitialized && providersState && providersState.isInitialized)),
      tap(([notificationState, providersState]: [NotificationsStateModel, ProvidersStateModel]) => {
        this.notifications = [];

        notificationState.collection.forEach(notification => {
          // Add missing provider title to AccountTokenExpired notification
          if (notification.type === NotificationType.AccountTokenExpired && typeof notification.provider === 'string') {
            const providerType = notification.provider as string;
            const provider = providersState.collection.find(p => p.type === providerType);

            const notificationAmended = Object.assign({}, notification);
            notificationAmended.provider = {
              type: notification.provider,
              title: provider ? provider.title : notification.provider
            };

            this.notifications.push(notificationAmended);
          } else {
            this.notifications.push(notification);
          }
        });

        this.updateDataSource();
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  ngOnDestroy() {
    this.store.dispatch(MarkNotificationsAsRead);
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

    this.notificationsFiltered = this.notifications.filter(n =>
      (this.filterType === 'all' || n.type === NotificationType[this.filterType]) &&
      (
        this.filterSearch === '' ||
        (n.type === NotificationType.AccountTokenExpired && this.flatten(n).provider_title.toLowerCase().indexOf(filterSearchClean) !== -1) ||
        (n.type === NotificationType.DataStudioTemplateError && this.flatten(n).connector_title.toLowerCase().indexOf(filterSearchClean) !== -1) ||
        (n.type === NotificationType.Generic && this.flatten(n).message.toLowerCase().indexOf(filterSearchClean) !== -1) ||
        (n.type === NotificationType.Announcement && this.flatten(n).message.toLowerCase().indexOf(filterSearchClean) !== -1)
      )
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
          const type = Object.keys(NotificationType)[Object.values(NotificationType).indexOf(notification.type)];
          return this.notificationTypesFriendly[type];
        case 'timestamp':
          return notification.createdAt.toISOString();
        default:
          return notification.type;
      }
    };
  }

  async dispatch(notification: NotificationModel, action: NotificationAction) {
    this.store.dispatch(new PatchNotificationStatus(notification, action));

    if (notification.type === NotificationType.AccountTokenExpired) {
      if (action === NotificationAction.View) {
        const organizationId = this.store.snapshot().organizations.selectedId;
        await this.router.navigate(['organizations', organizationId, 'sources']);
      }
    }
  }

  flatten(notification: NotificationModel): Dictionary {
    return flatten(notification);
  }

  isSuccess(notificationType: string, message: string) {
    if (notificationType === 'generic' && !this.isWarningMessage(message)) {
      return true;
    } else {
      return false;
    }
  }

  isWarning(notificationType: string, message: string) {
    const typesWarning = ['accountTokenExpired', 'sqlConnectionInvalid', 'dataStudioTemplateError'];

    if (typesWarning.indexOf(notificationType) > -1 || this.isWarningMessage(message)) {
      return true;
    } else {
      return false;
    }
  }

  isWarningMessage(message: string) {
    if (message && message.indexOf('declined') > -1) {
      return true;
    } else {
      return false;
    }
  }

  isHubMembership(notificationType: string) {
    const typesMembership = ['invitation', 'invitationAcceptance', 'invitationDismissal', 'removal'];

    if (typesMembership.indexOf(notificationType) > -1) {
      return true;
    } else {
      return false;
    }
  }

  viewAll() {
  }
}
