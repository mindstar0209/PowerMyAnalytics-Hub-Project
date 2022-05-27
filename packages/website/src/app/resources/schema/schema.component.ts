import {Component, OnInit, ViewChild} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {GetConnectorSchema, GetConnectorSchemaInformation, UpdateSchemaField} from '@store/connector/connector.actions';
import {BehaviorSubject, combineLatest, Observable} from 'rxjs';
import {ConnectorStateModel, SchemaInfo} from '@store/connector/connector.state';
import {MatTableDataSource} from '@angular/material/table';
import {SchemaItem} from '@pma/shared/types/connector';
import {MatSort} from '@angular/material/sort';
import {MatPaginator} from '@angular/material/paginator';
import {BaseComponent} from '@shared/components/base/base.component';
import {filter, map, takeUntil, tap} from 'rxjs/operators';
import {UserModel} from '@pma/shared/types/user';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {ConnectorModel} from '@pma/shared/types/connector/connector.model';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import {ActivatedRoute, Router} from '@angular/router';
import {MatSnackBar} from '@angular/material/snack-bar';

interface ExtendedSchemaItem extends SchemaItem {
  dependents: Set<string>;
  dependees?: string[];
  isHidden: boolean;
  isAdvanced?: boolean;
  fieldType: string;
  tablesList: string;
  joinsList: string;
  isSelected: boolean;
  isAvailable: boolean;
  isCommon: boolean;
}

function intersection(setA: Set<string>, setB: Set<string>) {
  const intersectionSet: Set<string> = new Set();
  for (const elem of setB) {
    if (setA.has(elem)) {
      intersectionSet.add(elem);
    }
  }
  return intersectionSet;
}

function union(setA: Set<string>, setB: Set<string>) {
  const unionSet: Set<string> = new Set(setA);
  for (const elem of setB) {
    unionSet.add(elem);
  }
  return unionSet;
}

const faker = require('faker/locale/en');

@Component({
  selector: 'app-schema',
  templateUrl: './schema.component.html',
  styleUrls: ['./schema.component.scss']
})
export class SchemaComponent extends BaseComponent implements OnInit {
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;
  @Select(state => state.connector) connectorState$: Observable<ConnectorStateModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  @ViewChild(MatSort, {static: false}) sort: MatSort;

  // Filter options
  connectorsGoogle = ['google_ads', 'google_mybusiness', 'google_analytics', 'google_searchconsole', 'google_youtube'];
  connectorsFiltered: ConnectorModel[] = [];
  languages: string[] = [];
  tables: any[] = [];

  // Filter values
  type: string;
  connector: BehaviorSubject<string>;
  language: BehaviorSubject<string>;
  filterSearch = '';
  filterTable = 'all';
  filterFieldType = 'all';

  // Table
  isLoadingSchema = true;
  displayedColumns: string[];
  displayedColumnsStandard: string[] = ['fieldSelect', 'label', 'fieldType', 'description', 'type', 'tables', 'join'];
  displayedColumnsEditing: string[] = ['fieldSelect', 'label', 'fieldType', 'description', 'type', 'tables', 'join', 'isAdvanced', 'isHidden', 'faker'];
  dataSource: MatTableDataSource<ExtendedSchemaItem>;
  data: ExtendedSchemaItem[] = [];

  // Field counts
  fieldsSelected = '';
  fieldsCountTotal = 0;
  fieldsCountFilters = 0;
  fieldsCountSelected = 0;
  fieldsCountAvailable = 0;

  // Admin
  isAdmin = false;
  isEditing = false;

  // Faker for dummy data
  fakerClassesExclude = ['locales', 'locale', 'localeFallback', 'definitions', 'fake', 'unique'];
  fakerClasses: string[] = [];
  fakerClass: string;
  fakerSubclasses: string[] = [];
  fakerSubclass: string;
  fakerCustomCsv: string;
  fakerFieldEdit = '';

  constructor(private store: Store,
              private activatedRoute: ActivatedRoute,
              private router: Router,
              private snackBar: MatSnackBar) {
    super();

    // Start with requested connector, or most popular connector
    const typeRequested = this.activatedRoute.snapshot.paramMap.get('id');
    this.type = typeRequested || 'facebook_ads';
    this.connector = new BehaviorSubject<string>(this.type);
    this.language = new BehaviorSubject<string>('en');
    this.isLoadingSchema = true;

    this.displayedColumns = this.displayedColumnsStandard;
  }

  ngOnInit(): void {
    // Check if user is admin
    this.user$.pipe(
      filter(Boolean),
      tap((user: UserModel) => this.isAdmin = user.isAdmin),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Get connectors
    this.connectors$.pipe(
      filter(state => state && state.isInitialized),
      map(state => state.collection),
      tap((connectors: ConnectorModel[]) => {
        // console.log('Connectors:', connectors);
        this.connectorsFiltered = connectors
          .filter(c => c.provider !== 'google' || this.connectorsGoogle.findIndex(g => g === c.type) > -1)
          .sort((a, b) => a.title.toLowerCase() > b.title.toLowerCase() ? 1 : -1);
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Get connector schema when connector changes
    this.connector.pipe(
      tap((connector: string) => {
        this.type = connector;
        this.type = this.type === 'facebook_instagram_ads' ? 'facebook_ads' : this.type;
        this.isLoadingSchema = true;
        this.clearAll();

        console.log('Get schema:', this.type);
        this.store.dispatch([
          new GetConnectorSchema(this.type),
          new GetConnectorSchemaInformation(this.type),
        ]);

        this.dataSource = new MatTableDataSource([] as any);
      })
    ).subscribe();

    // Build schema
    combineLatest([this.connectorState$, this.language]).pipe(
      map(([state, lang]) => [state.schema, state.schemaInfo, lang]),
      filter((states: Array<any>) => states.every(Boolean)),
      tap(([schema, schemaInfo, lang]: [SchemaItem[], SchemaInfo, string]) => {
        // Build schema

        this.data = schema.map(originalItem => ({
          isHidden: originalItem.hidden || false,
          ...originalItem,
          ...schemaInfo[lang][originalItem.name],
          type: originalItem.semantics?.semanticType,
          typeFomatted: originalItem.semantics && originalItem.semantics.semanticType && originalItem.semantics.semanticType.indexOf('CURRENCY') > -1 ? 'CURRENCY' : originalItem.semantics?.semanticType,
          fieldType: originalItem.semantics?.conceptType,
          dependents: this.getDependents(originalItem),
          tablesList: originalItem.tables ? originalItem.tables.map(t => readableName(t)).join(', ') : '',
          joinsList: originalItem.join ? originalItem.join.map(t => readableName(t)).join(', ') : '',
          isSelected: false,
          isAvailable: true,
          isCommon: this.isCommonField(originalItem)
        }));
        this.addDependees();

        // Set language options
        this.languages = Object.keys(schemaInfo);

        // Set table options
        this.tables = [];
        for (const field of this.data) {
          for (const table of field.tables) {
            // Add or update table info
            const tableInfo = this.tables.find(t => t.value === table);

            if (!tableInfo) {
              this.tables.push({
                value: table,
                label: readableName(table),
                fieldCount: 0
              });
            } else if (!field.isHidden && !field.isAdvanced) {
              tableInfo.fieldCount++;
            }
          }
        }
        this.tables.sort((a, b) => a.label <= b.label ? -1 : 1);
        this.filterTable = 'all';

        // Filter schema
        this.updateTable();

        // Show schema
        this.isLoadingSchema = false;
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  isCommonField(item: SchemaItem): boolean {
    // PMA fields and date fields are considered common fields
    const commonDateFields = [
      'year',
      'year_quarter',
      'month',
      'year_week',
      'quarter',
      'month_only',
      'week',
      'month_day',
      'day_of_week',
      'day_of_month',
      'date_actual',
      'hour'
    ];

    if (commonDateFields.indexOf(item.name) > -1) {
      return true;
    }

    if (item.label.indexOf('PMA') > -1) {
      return true;
    }

    if (item.label === 'Data Source') {
      return true;
    }

    return false;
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

  private getSortingDataAccessor() {
    return (data: ExtendedSchemaItem, sortHeaderId: string) => {
      switch (sortHeaderId) {
        case 'fieldSelect':
          // Put selected items at the top, metrics first
          if (data.isSelected) {
            if (data.fieldType === 'DIMENSION') {
              return 'a';
            } else if (data.fieldType === 'METRIC') {
              return 'b';
            } else {
              return 'c';
            }
          } else {
            return 'd';
          }
        default:
          return data[sortHeaderId];
      }
    };
  }

  sortByInitial() {
    // Initially sort on field name
    this.sort.active = 'label';
    this.sort.direction = 'asc';
    this.sort.sortChange.emit();
  }

  sortOnSelected() {
    // Sort so that selected fields are at the top
    this.sort.active = 'fieldSelect';
    this.sort.direction = 'asc';
    this.sort.sortChange.emit();
  }

  clearAll() {
    this.filterSearch = '';
    this.filterTable = 'all';
    this.filterFieldType = 'all';

    this.fieldsSelected = '';
    this.fieldsCountTotal = 0;
    this.fieldsCountFilters = 0;
    this.fieldsCountSelected = 0;
    this.fieldsCountAvailable = 0;
  }

  clearFilters() {
    this.filterSearch = '';
    this.filterTable = 'all';
    this.filterFieldType = 'all';

    this.updateTable();
  }

  clearSelectedFields() {
    this.data.forEach(d => d.isSelected = false);

    this.updateAvailableFields();
    this.updateTable();
  }

  updateSelection(field: ExtendedSchemaItem, isSelected: boolean) {
    // console.log('updateSelection', field.label, isSelected);
    field.isSelected = isSelected;
    if (isSelected) {
      field.isAvailable = false; // Selected fields are a separate set from available fields
    }

    this.updateAvailableFields();
    this.updateTable();
  }

  updateTable() {
    let data = this.data;

    // Filter advanced and hidden fields for non-admins
    if (!this.isAdmin) {
      data = this.data.filter(d => !d.isAdvanced && !d.isHidden);
    }

    this.fieldsCountTotal = data.length;

    // Filter on available fields
    // console.log('Filter schema (available):');
    data = data.filter(d => d.isSelected || d.isAvailable);
    this.fieldsCountAvailable = data.length;

    // Get selected fields
    const fieldsSelectedRaw = data.filter(d => d.isSelected);
    this.fieldsSelected = fieldsSelectedRaw.sort((a, b) => a.fieldType >= b.fieldType ? 1 : -1).map(d => d.label).join(', ');
    this.fieldsCountSelected = fieldsSelectedRaw.length;

    // Filter on field type
    // console.log('Filter schema (field type):', this.filterFieldType);
    if (this.filterFieldType !== 'all') {
      data = data.filter(d =>
        d.isSelected ||
        (d.semantics && d.semantics.conceptType && d.semantics.conceptType.toLowerCase() === this.filterFieldType));
    }

    // Filter on table selection
    // console.log('Filter schema (table):', this.filterTable);
    if (this.filterTable !== 'all') {
      data = data.filter(d =>
        d.isSelected ||
        d.tables.indexOf(this.filterTable) > -1);
    }

    // Filter on seach string
    // console.log('Filter schema (search):', this.filterSearch);
    if (this.filterSearch !== '') {
      const cleanFilter = this.filterSearch.toLowerCase();
      data = data.filter(d =>
        d.isSelected ||
        [d.name, d.label, d.description, d.tables.join(',')].some(s => s.toLowerCase().indexOf(cleanFilter) > -1));
    }

    // Update counts
    this.fieldsCountFilters = data.length;

    // Set table data
    // console.log('Data:', data);
    this.dataSource = new MatTableDataSource(data as any);
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.dataSource.sortingDataAccessor = this.getSortingDataAccessor();
    this.sortByInitial();

    // Sort on selected fields if any fields are selected
    if (this.fieldsCountSelected > 0) {
      this.sortOnSelected();
    }
  }

  updateAvailableFields() {
    // Update available fields to be those which share tables/joins with the fields already selected, enforcing rules for "collection" fields

    const isDebug = false;
    let isCollection = false;
    let isCollectionPrefix = '';

    // Set fields selected
    const fieldsSelected = this.data.filter(d => d.isSelected);
    if (isDebug) {
      console.log('Fields selected:', fieldsSelected);
    }

    if (fieldsSelected.length === 0) {
      this.data.forEach(f => f.isAvailable = true);
      return;
    }

    // Get intersection of tables/joins for all selected fields
    let tables: Set<string> = new Set();

    if (fieldsSelected.length > 0) {
      fieldsSelected.forEach((field) => {
        if (field.tables) {
          let tablesJoins = new Set(field.tables);
          if (field.join) {
            tablesJoins = union(tablesJoins, new Set(field.join));
          }

          if (tables.size === 0) {
            // First field with tables
            tables = tablesJoins;
          } else {
            tables = intersection(tables, tablesJoins);
          }
        }
      });

      if (isDebug) {
        console.log('Tables intersection for selected fields:', tables);
      }

      // Handle collections, capturing collection-prefix for first selected "collection" field
      for (const field of fieldsSelected) {
        if (field.collection) {
          isCollection = true;
          isCollectionPrefix = field.name.replace('_key_formula', '').replace('_key', '').replace('_value', '');
          break;
        }
      }

      if (isDebug) {
        console.log('Collection:', isCollection, isCollectionPrefix);
      }
    }

    // Update available fields
    this.data.forEach(f => {
      // Check each field that is not already selected
      if (f.isSelected || (!this.isEditing && (f.isAdvanced || f.isHidden))) {
        return;
      }

      // Handle collections:
      // When a user has selected a "collection" field, require that other METRICS share the collection prefix, and require that other DIMENSIONS
      // which are also collections share the collection prefix. Other DIMENSIONS whch are not collections are potentially still available.
      let isCollectionExcluded = false;

      if (isCollection) {
        let isExclude = false;

        if (f.semantics.conceptType === 'METRIC' && f.name.indexOf(isCollectionPrefix) === -1) {
          isExclude = true;
        }

        if (f.semantics.conceptType === 'DIMENSION' && f.collection && f.name.indexOf(isCollectionPrefix) === -1) {
          isExclude = true;
        }

        if (isExclude) {
          if (isDebug) {
            console.log('Field excluded (collection):', isCollectionPrefix, f.name, f.semantics.conceptType, f.collection);
          }
          f.isAvailable = false;
          isCollectionExcluded = true;
        }
      }

      // If the field was not already excluded due to collection rules, than check if it is compatible according to tables/joins rules
      if (!isCollectionExcluded) {
        if (!f.tables) {
          // Since the field doesn't have tables, it is available
          f.isAvailable = true;
        } else {
          // Include field if it has at least one of the tables/joins from other selected fields
          let tablesJoins = new Set(f.tables);
          if (f.join) {
            tablesJoins = union(tablesJoins, new Set(f.join));
          }

          let isIntersection = false;
          for (const t of tablesJoins) {
            if (tables.has(t)) {
              isIntersection = true;
              break;
            }
          }

          if (isIntersection) {
            f.isAvailable = true;
            if (isDebug) {
              console.log('Field included:', f.name, tables, tablesJoins);
            }
          } else {
            f.isAvailable = false;
            if (isDebug) {
              console.log('Field excluded (tables/joins):', f.name, tables, tablesJoins);
            }
          }
        }
      }
    });
  }

  connectorChanged(connector: string) {
    // Route to this page so that the connector is in the URL
    this.router.navigate(['resources', 'schema', connector]);

    // Set connector and change language back to default english
    this.type = connector;
    this.language.next('en');
    this.connector.next(connector);

    this.isLoadingSchema = true;
  }

  changeIsEditing() {
    if (this.isEditing) {
      this.displayedColumns = this.displayedColumnsEditing;
    } else {
      this.displayedColumns = this.displayedColumnsStandard;
    }
  }

  change(item: ExtendedSchemaItem, field: string, value) {
    // console.log('Admin edit:', field, value);

    switch (field) {
      case 'label':
        item.label = value;
        break;
      case 'description':
        item.description = value;
        break;
      case 'isHidden':
        item.isHidden = value;
        break;
      case 'isAdvanced':
        item.isAdvanced = value;
        break;
    }

    this.store.dispatch(new UpdateSchemaField(this.type, this.language.value, item.name, field, value));
  }

  fakerEdit(field: any) {
    this.fakerClasses = Object.keys(faker).filter(c => this.fakerClassesExclude.indexOf(c) === -1).sort((a, b) => a < b ? -1 : 1);
    this.fakerClasses.unshift('CUSTOM');

    this.fakerFieldEdit = field.name;

    if (field.faker) {
      this.fakerClass = field.faker.class;
      this.fakerSubclass = field.faker.subclass;
      this.fakerCustomCsv = field.faker.customCsv;

      if (this.fakerClass !== 'CUSTOM') {
        this.fakerSubclasses = Object.keys(faker[this.fakerClass]).sort((a, b) => a < b ? -1 : 1);
      }
    } else {
      this.fakerClass = this.fakerClasses[0];
      this.fakerCustomCsv = '';

      if (this.fakerClass !== 'CUSTOM') {
        this.fakerSubclasses = Object.keys(faker[this.fakerClass]).sort((a, b) => a < b ? -1 : 1);
        this.fakerSubclass = this.fakerSubclasses.length > 0 ? this.fakerSubclasses[0] : undefined;
      }
    }
  }

  fakerSetClass() {
    if (this.fakerClass !== 'CUSTOM') {
      this.fakerSubclasses = Object.keys(faker[this.fakerClass]);
      this.fakerSubclass = this.fakerSubclasses.length > 0 ? this.fakerSubclasses[0] : undefined;
      this.fakerCustomCsv = '';
    }
  }

  fakerCancel() {
    this.fakerFieldEdit = '';
  }

  fakerExample() {
    const examples = [];

    for (let i = 0; i < 10; i++) {
      examples.push(faker[this.fakerClass][this.fakerSubclass]());
    }

    this.snackBar.open(examples.join(', '), null, {duration: 3000});
  }

  fakerSave(field: any) {
    if (this.fakerClass === 'CUSTOM' && this.fakerCustomCsv === '') {
      this.snackBar.open('Provide custom values separated by commas', null, {duration: 3000});
      return;
    }

    const fakerValue = {
      class: this.fakerClass,
      subclass: this.fakerSubclass || 'CUSTOM',
      customCsv: this.fakerCustomCsv,
      isManual: true
    };

    //  console.log('Faker save:', this.fakerFieldEdit, fakerValue);
    this.store.dispatch(new UpdateSchemaField(this.type, this.language.value, this.fakerFieldEdit, 'faker', fakerValue));
    field.faker = fakerValue;

    this.fakerFieldEdit = '';
  }

  fakerTest() {
    console.log('Faker functions:', Object.keys(faker));
    console.log('Faker functions animal:', Object.keys(faker.animal));

    const randomName = faker.name.findName(); // Rowan Nikolaus
    const randomEmail = faker.internet.email(); // Kassandra.Haley@erich.biz
    const randomCard = faker.helpers.createCard(); // random contact card containing many properties
    console.log('Faker test:', randomName, randomEmail, randomCard);
  }
}
