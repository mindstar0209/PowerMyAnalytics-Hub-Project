import {Component, Input, OnInit, ViewChild} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {GetConnectorSchema, GetConnectorSchemaInformation, UpdateSchemaField} from '@store/connector/connector.actions';
import {BehaviorSubject, combineLatest, Observable} from 'rxjs';
import {ConnectorStateModel, SchemaInfo} from '@store/connector/connector.state';
import {MatTableDataSource} from '@angular/material/table';
import {SchemaItem} from '../../../../../../shared/types/connector';
import {MatSort} from '@angular/material/sort';
import {MatPaginator} from '@angular/material/paginator';
import {BaseComponent} from '@shared/components/base/base.component';
import {filter, map, takeUntil, tap} from 'rxjs/operators';
import {UserModel} from '../../../../../../shared/types/user';

interface ExtendedSchemaItem extends SchemaItem {
  dependents: Set<string>;
  dependees?: string[];
  isHidden: boolean;
  isAdvanced?: boolean;
}

@Component({
  selector: 'app-schema',
  templateUrl: './schema.component.html',
  styleUrls: ['./schema.component.scss']
})
export class SchemaComponent extends BaseComponent implements OnInit {
  @Select(state => state.connector) connectorState$: Observable<ConnectorStateModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  @Input() type: string;

  isAdmin = false;

  language: BehaviorSubject<string> = new BehaviorSubject<string>('en');
  languages: string[] = [];

  modeFilter: BehaviorSubject<string> = new BehaviorSubject<string>('admin');
  modes: string[] = ['admin', 'advanced', 'standard'];

  // Label	Description	Name	Type	Data Type	Tables
  displayedColumns: string[] = ['label', 'description', 'type', 'tables', 'isAdvanced'];
  dataSource: MatTableDataSource<ExtendedSchemaItem[]>;

  data: ExtendedSchemaItem[] = [];
  filter = '';

  @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  @ViewChild(MatSort, {static: false}) sort: MatSort;

  constructor(private store: Store) {
    super();
  }

  ngOnInit(): void {
    this.store.dispatch([
      new GetConnectorSchema(this.type),
      new GetConnectorSchemaInformation(this.type),
    ]);

    combineLatest([this.connectorState$, this.language]).pipe(
      map(([state, lang]) => [state.schema, state.schemaInfo, lang]),
      filter((states: Array<any>) => states.every(Boolean)),
      tap(([schema, schemaInfo, lang]: [SchemaItem[], SchemaInfo, string]) => {
        this.languages = Object.keys(schemaInfo);

        this.data = schema.map(originalItem => ({
          isHidden: false,
          ...originalItem,
          ...schemaInfo[lang][originalItem.name],
          type: originalItem.semantics?.semanticType,
          dependents: this.getDependents(originalItem)
        }));

        this.addDependees();

        this.updateTable();
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    this.modeFilter.pipe(
      tap(() => this.updateTable()),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Check if user is admin
    this.user$.pipe(
      tap(() => this.isAdmin = false),
      filter(Boolean),
      map((user: UserModel) => Boolean(user.isAdmin)),
      tap(isAdmin => this.isAdmin = isAdmin),
      filter(isAdmin => isAdmin && this.displayedColumns.indexOf('isHidden') === -1),
      tap(() => this.displayedColumns.push('isHidden')),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  getDependents(item: SchemaItem): Set<string> {
    if (!item.formula) {
      return new Set();
    }

    return new Set(item.formula.split(/[^a-zA-Z0-9_]/g));
  }

  addDependees() {
    const dependencies = {};
    this.data.forEach(datum => {
      if (!datum.isHidden) {
        datum.dependents.forEach(d => {
          if (!(d in dependencies)) {
            dependencies[d] = new Set();
          }
          dependencies[d].add(datum.label);
        });
      }
    });

    this.data.forEach(datum => {
      if (datum.name in dependencies) {
        datum.dependees = [...dependencies[datum.name]];
      }
    });
  }

  updateTable() {
    const cleanFilter = this.filter.toLowerCase();
    let data = this.data.filter(d =>
      [d.name, d.label, d.description, d.tables.join(',')].some(s =>
        s.toLowerCase().indexOf(cleanFilter) > -1));

    const mode = this.modeFilter.getValue();

    if (mode === 'standard') {
      data = data.filter(d => !d.isAdvanced);
    }
    if (mode !== 'admin') {
      data = data.filter(d => !d.isHidden);

    }

    this.dataSource = new MatTableDataSource(data as any);
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  change(item: ExtendedSchemaItem, field: string, value) {
    console.log(field, value);
    this.store.dispatch(new UpdateSchemaField(this.type, this.language.value, item.name, field, value));
  }

}
