import {AfterViewInit, Component, Input, OnInit, ViewChild} from '@angular/core';
import {MatTableDataSource} from '@angular/material/table';
import {EntityLogModel} from '@pma/shared/types/logs';
import {MatPaginator} from '@angular/material/paginator';
import {MatSort} from '@angular/material/sort';

@Component({
  selector: 'app-logs-table',
  templateUrl: './logs-table.component.html',
  styleUrls: ['./logs-table.component.scss']
})
export class LogsTableComponent implements OnInit, AfterViewInit {

  displayedColumns: string[] = ['type', 'createdAt'];
  dataSource: MatTableDataSource<EntityLogModel>;

  @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  @ViewChild(MatSort, {static: false}) sort: MatSort;

  @Input() logs: EntityLogModel[];

  ngOnInit() {
    // Transloco chokes on badly-formatted error:  Error: {\"response\":{\"error\":\"
    this.logs.forEach(l => {
      if (l.type === 'taskError' && 'error' in l.params) {
        l.params = Object.assign({}, l.params);
        l.params.error = l.params.error.replace(/\\"/g, '').replace(/\{/g, '').replace(/\}/g, '');
      }
    });

    this.dataSource = new MatTableDataSource(this.logs);
    // console.log('Logs:', this.logs);
  }

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

}
