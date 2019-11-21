import { KeyValue, KeyValuePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, ViewChild } from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { Select, Store } from '@ngxs/store';
import { BaseComponent } from '@shared/components/base/base.component';
import { OrganizationsState } from '@store/organizations/organizations.state';
import { Observable } from 'rxjs';
import { takeUntil, tap } from 'rxjs/operators';
import { OrganizationUserData } from '../../../../../../../shared/interfaces/organization.interface';
import { OrganizationModel } from '../../../../../../../shared/models/organization.model';
import { FilterPredicate } from '../../../../../../../shared/utils/filter-predicate';

@Component({
  selector: 'app-organization-members',
  templateUrl: './organization-members.component.html',
  styleUrls: ['./organization-members.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrganizationMembersComponent extends BaseComponent implements OnInit {

  displayedColumns: string[] = ['members', 'role'];
  dataSource: MatTableDataSource<KeyValue<string, OrganizationUserData>>;

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @ViewChild(MatPaginator, {static: true}) paginator: MatPaginator;
  @ViewChild(MatSort, {static: false}) sort: MatSort;

  constructor(private store: Store, private keyValue: KeyValuePipe) {
    super();
  }

  ngOnInit() {
    this.updateDataOnChange();
  }

  applyFilter(filterValue: string) {
    this.dataSource.filter = filterValue.trim().toLowerCase();
    this.dataSource.paginator.firstPage();
  }

  private updateDataOnChange() {
    this.organization$.pipe(
      tap(organization => {
        this.dataSource = new MatTableDataSource(this.keyValue.transform(organization.usersData));
        console.log(this.dataSource);
        this.dataSource.paginator = this.paginator;
        this.dataSource.sort = this.sort;
        this.dataSource.filterPredicate = FilterPredicate.byKeyValue
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe()
  }
}
