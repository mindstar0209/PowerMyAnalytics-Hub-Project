import {AfterViewInit, Component, Input, ViewChild} from '@angular/core';
import {MatTableDataSource} from '@angular/material/table';
import {MatSort} from '@angular/material/sort';
import {Select} from '@ngxs/store';
import {Observable} from 'rxjs';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {BaseComponent} from '@shared/components/base/base.component';
import {ConnectorUsage} from '../google-data-studio.component';
import {MatPaginator} from '@angular/material/paginator';

@Component({
  selector: 'app-usage-table',
  templateUrl: './usage-table.component.html',
  styleUrls: ['./usage-table.component.scss']
})
export class UsageTableComponent extends BaseComponent implements AfterViewInit {

  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;

  displayedColumns: string[] = ['connector', 'account', 'usageKey', 'lastUsed', 'actions'];
  dataSource: MatTableDataSource<ConnectorUsage>;

  @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  @ViewChild(MatSort, {static: false}) sort: MatSort;

  private usage_: ConnectorUsage[] = [];

  @Input()
  set usage(usage: ConnectorUsage[]) {
    this.usage_ = usage;
    this.updateDataSource();
  }

  constructor() {
    super();
  }


  ngAfterViewInit() {
    this.updateDataSource();
  }

  updateDataSource() {
    this.dataSource = new MatTableDataSource(this.usage_);
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;
    this.dataSource.sortingDataAccessor = this.getSortingDataAccessor(this.usage_)
  }


  private getSortingDataAccessor(usage: ConnectorUsage[]) {
    return (data: ConnectorUsage, sortHeaderId: string) => {
      switch (sortHeaderId) {
        case 'account':
          return data.account.displayName;
        default:
          return data[sortHeaderId];
      }
    };
  }
}
