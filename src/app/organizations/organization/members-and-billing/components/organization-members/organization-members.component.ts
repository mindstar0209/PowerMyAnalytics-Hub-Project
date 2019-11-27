import { KeyValuePipe } from '@angular/common';
import { AfterViewInit, ChangeDetectionStrategy, Component, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { Select, Store } from '@ngxs/store';
import { BaseComponent } from '@shared/components/base/base.component';
import { OrganizationsState } from '@store/organizations/organizations.state';
import { Observable } from 'rxjs';
import { takeUntil, tap } from 'rxjs/operators';
import { OrganizationModel } from '../../../../../../../shared/types/organization';
import { PublicUserData } from '../../../../../../../shared/types/user';
import { InviteMemberDialogComponent } from '../invite-member-dialog/invite-member-dialog.component';

@Component({
  selector: 'app-organization-members',
  templateUrl: './organization-members.component.html',
  styleUrls: ['./organization-members.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrganizationMembersComponent extends BaseComponent implements AfterViewInit {

  displayedColumns: string[] = ['displayName', 'role', 'actions'];
  dataSource: MatTableDataSource<PublicUserData>;

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  @ViewChild(MatSort, {static: false}) sort: MatSort;

  constructor(private store: Store, private keyValue: KeyValuePipe, private dialog: MatDialog) {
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
