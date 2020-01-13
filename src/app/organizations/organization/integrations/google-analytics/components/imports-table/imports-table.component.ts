import {AfterViewInit, Component, Input, ViewChild} from '@angular/core';
import {MatTableDataSource} from '@angular/material/table';
import {MatSort} from '@angular/material/sort';
import {GoogleAnalyticsImportModel} from '../../../../../../../../shared/types/import';
import {Select} from '@ngxs/store';
import {Observable} from 'rxjs';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {offsetLabel} from '../../../../../../../../shared/utils/date/date';

@Component({
  selector: 'app-imports-table',
  templateUrl: './imports-table.component.html',
  styleUrls: ['./imports-table.component.scss']
})
export class ImportsTableComponent implements AfterViewInit {

  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;

  displayedColumns: string[] = ['connector', 'dataSource', 'profile', 'time', 'createdAt', 'actions'];
  dataSource: MatTableDataSource<GoogleAnalyticsImportModel>;

  // @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  @ViewChild(MatSort, {static: false}) sort: MatSort;

  private imports_: GoogleAnalyticsImportModel[] = [];

  @Input()
  set imports(imports: GoogleAnalyticsImportModel[]) {
    this.imports_ = imports;
    this.updateDataSource();
  }

  ngAfterViewInit() {
    this.updateDataSource();
  }

  updateDataSource() {
    this.dataSource = new MatTableDataSource(this.imports_);
    // this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.dataSource.sortingDataAccessor = this.getSortingDataAccessor(this.imports_)
  }

  offsetLabel(offset) {
    return offsetLabel(offset);
  }

  private getSortingDataAccessor(imports: GoogleAnalyticsImportModel[]) {
    return (data: GoogleAnalyticsImportModel, sortHeaderId: string) => {
      switch (sortHeaderId) {
        case 'connector':
          return data.connector.type;
        case 'time':
          return data.settings.timeOffset;
        default:
          return data[sortHeaderId];
      }
    };
  }

}
