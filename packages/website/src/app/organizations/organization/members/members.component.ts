import {AfterViewInit, Component, ViewChild} from '@angular/core';
import {MatTableDataSource} from '@angular/material/table';
import {PublicUserData} from '@pma/shared/types/user';
import {Select, Store} from '@ngxs/store';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {Observable} from 'rxjs';
import {OrganizationModel} from '@pma/shared/types/organization';
import {MatPaginator} from '@angular/material/paginator';
import {MatSort} from '@angular/material/sort';
import {MatDialog} from '@angular/material/dialog';
import {InviteMemberDialogComponent} from './invite-member-dialog/invite-member-dialog.component';
import {distinctUntilChanged, filter, takeUntil, tap} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationsService} from '@core/services/organizations/organizations.service';

@Component({
  selector: 'app-members',
  templateUrl: './members.component.html',
  styleUrls: ['./members.component.scss']
})
export class MembersComponent extends BaseComponent implements AfterViewInit {

  displayedColumns: string[] = ['displayName', 'role', 'billing', 'actions'];
  dataSource: MatTableDataSource<PublicUserData>;
  filterSearch = '';

  organization: OrganizationModel;
  usersBilling: any = {};

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  @ViewChild(MatSort, {static: false}) sort: MatSort;

  constructor(private store: Store, private dialog: MatDialog, private organizationService: OrganizationsService) {
    super();
  }

  ngAfterViewInit() {
    this.updateDataOnChange();
  }

  addMemberDialog() {
    this.dialog.open(InviteMemberDialogComponent, {minWidth: 500, minHeight: 200, panelClass: ['member-dialog']});
  }

  applyFilter(filterValue: string) {
    this.filterSearch = filterValue.trim().toLowerCase();
    this.dataSource.filter = this.filterSearch;
    this.dataSource.paginator.firstPage();
  }

  strContains(str1: string, str2: string) {
    return str1.toLowerCase().indexOf(str2) > -1;
  }

  setBillingUsers(user: PublicUserData, isBilling: boolean = true) {
    // Update set of users which should receive billing notifications, when there is a change

    if (this.usersBilling[user.uid] !== isBilling) {
      this.usersBilling[user.uid] = isBilling;
      const usersBillingIds = Object.keys(this.usersBilling).filter(uid => this.usersBilling[uid]);

      this.organizationService.updateBillingUsers(this.organization.id, usersBillingIds);
    }
  }

  private updateDataOnChange() {
    this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      tap((organization: OrganizationModel) => {
        this.dataSource = new MatTableDataSource(organization.usersData);
        this.dataSource.paginator = this.paginator;
        this.dataSource.sort = this.sort;
        this.dataSource.sortingDataAccessor = this.getSortingDataAccessor(organization);
        this.dataSource.filterPredicate =
          (user: PublicUserData, filterValue: string) =>
            this.strContains(user.displayName, filterValue) || this.strContains(user.email, filterValue) || this.strContains(organization.users[user.uid], filterValue);
        this.dataSource.filter = this.filterSearch;

        this.organization = organization;
        this.usersBilling = {};

        if (this.organization.billing.users) {
          organization.usersData.forEach(user => {
            this.usersBilling[user.uid] = this.organization.billing.users.indexOf(user.uid) > -1;
          });
        }
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  private getSortingDataAccessor(organization: OrganizationModel) {
    return (data: PublicUserData, sortHeaderId: string) => {
      return sortHeaderId === 'role'
        ? organization.users[data.uid]
        : data[sortHeaderId];
    };
  }
}
