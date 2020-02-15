import {AfterViewInit, Component, ViewChild} from '@angular/core';
import {MatTableDataSource} from '@angular/material/table';
import {PublicUserData} from '../../../../../shared/types/user';
import {Select, Store} from '@ngxs/store';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {Observable} from 'rxjs';
import {OrganizationModel} from '../../../../../shared/types/organization';
import {MatPaginator} from '@angular/material/paginator';
import {MatSort} from '@angular/material/sort';
import {MatDialog} from '@angular/material/dialog';
import {InviteMemberDialogComponent} from './invite-member-dialog/invite-member-dialog.component';
import {takeUntil, tap} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';

@Component({
  selector: 'app-members',
  templateUrl: './members.component.html',
  styleUrls: ['./members.component.scss']
})
export class MembersComponent extends BaseComponent implements AfterViewInit {


  displayedColumns: string[] = ['displayName', 'role', 'actions'];
  dataSource: MatTableDataSource<PublicUserData>;

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  @ViewChild(MatSort, {static: false}) sort: MatSort;

  constructor(private store: Store, private dialog: MatDialog) {
    super();
  }

  /**
   * TODO docs
   */
  ngAfterViewInit() {
    this.updateDataOnChange();
  }

  /**
   * TODO docs
   */
  addMemberDialog() {
    this.dialog.open(InviteMemberDialogComponent, {
      minWidth: 320,
    });
  }

  /**
   * TODO docs
   * @param filterValue string
   */
  applyFilter(filterValue: string) {
    this.dataSource.filter = filterValue.trim().toLowerCase();
    this.dataSource.paginator.firstPage();
  }

  strContains(str1: string, str2: string) {
    return str1.toLowerCase().indexOf(str2) > -1;
  }

  /**
   * TODO docs
   */
  private updateDataOnChange() {
    this.organization$.pipe(
      tap(organization => {
        this.dataSource = new MatTableDataSource(organization.usersData);
        this.dataSource.paginator = this.paginator;
        this.dataSource.sort = this.sort;
        this.dataSource.sortingDataAccessor = this.getSortingDataAccessor(organization);
        this.dataSource.filterPredicate =
          (user: PublicUserData, filter: string) =>
            this.strContains(user.displayName, filter) || this.strContains(user.email, filter) || this.strContains(organization.users[user.uid], filter);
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
