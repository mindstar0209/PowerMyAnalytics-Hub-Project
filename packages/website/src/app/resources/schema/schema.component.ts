import {Component, ElementRef, OnInit, ViewChild} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {
  GetConnectorSchema,
  GetConnectorSchemaCompetitor,
  GetConnectorSchemaInformation,
  UpdateSchemaField,
  RemoveSchemaField,
} from '@store/connector/connector.actions';
import {BehaviorSubject, combineLatest, Observable} from 'rxjs';
import {ConnectorStateModel, SchemaInfo} from '@store/connector/connector.state';
import {MatTableDataSource} from '@angular/material/table';
import {DummyValue, SchemaItem} from '@pma/shared/types/connector';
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
import {connectorsGoogle} from '@pma/shared/utils/connectors/connectors';
import {faker} from '@faker-js/faker';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as ExcelJS from 'exceljs';
import {DisplayError} from '@core/store/app/app.actions';
import {CompetitorInfo} from '@pma/shared/interfaces/competitor-info';
import {ProgressComponent} from 'src/app/components/progress/progress.component';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';

interface ExtendedSchemaItem extends SchemaItem {
  dependents: Set<string>;
  dependees?: string[];
  isHidden: boolean;
  isAdvanced?: boolean;
  fieldType: string;
  tablesList: string;
  joinsList: string;
  isSelected: boolean; // Selection state
  isAvailable: boolean; // Selection state
  isCommon: boolean; // Highlight fields common to all tables
  isPII?: boolean; // Identify personally-identifiable fields such as address, telephone, etc
  competitorsInfo?: {
    [key: string]: CompetitorInfo;
  };
  competitorInfoSelected?: CompetitorInfo;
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

@Component({
  selector: 'app-schema',
  templateUrl: './schema.component.html',
  styleUrls: ['./schema.component.scss'],
})
export class SchemaComponent extends BaseComponent implements OnInit {
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;
  @Select(state => state.connector) connectorState$: Observable<ConnectorStateModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  @ViewChild(MatSort, {static: false}) sort: MatSort;

  loaderDialog: MatDialogRef<ProgressComponent>;

  // Filter options
  connectorsFiltered: ConnectorModel[] = [];
  languages: string[] = [];
  tables: any[] = [];

  // Filter values
  type: string;
  connector: BehaviorSubject<string>;
  language: BehaviorSubject<string>;
  competitor: BehaviorSubject<string>;
  filterSearch = '';
  filterTable = 'all';
  filterFieldType = 'all';
  filterFieldAttribute = 'all';

  // Table
  isLoadingSchema = true;
  displayedColumns: string[];
  displayedColumnsStandard: string[] = ['fieldSelect', 'label', 'description', 'fieldType', 'type', 'tables', 'join'];
  displayedColumnsStandardWithCompetitor: string[] = [
    'fieldSelect',
    'label',
    'description',
    'fieldType',
    'competitor',
    'type',
    'tables',
    'join',
  ];
  displayedColumnsEditing: string[] = [
    'label',
    'description',
    'fieldType',
    'type',
    'isAdvanced',
    'isHidden',
    'isPII',
    'faker',
  ];
  displayedColumnsEditingWithCompetitor: string[] = [
    'label',
    'description',
    'fieldType',
    'competitor',
    'type',
    'isAdvanced',
    'isHidden',
    'isPII',
    'faker',
  ];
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

  // DEFAULTS && CUSTOMS constants
  DEFAULT_VALUE = 'DEFAULT';
  CUSTOM_VALUE = 'CUSTOM';

  // Faker for dummy data
  fakerClassesExclude = ['definitions', '_defaultRefDate', '_mersenne', 'rawDefinitions'];
  fakerClasses: string[] = [];
  fakerClass: string;
  // Exclude deprecated faker subclasses
  fakerSubclassesExclude = {
    random: [
      'number',
      'float',
      'uuid',
      'boolean',
      'hexaDecimal',
      'arrayElement',
      'arrayElements',
      'objectElement',
      'image',
    ],
    datatype: ['hexaDecimal', 'number'],
  };
  fakerDefualtSubclassesExclude = ['faker', 'fake'];
  fakerSubclasses: string[] = [];
  fakerSubclass: string;
  fakerCustomCsv: string;
  fakerFieldEdit = '';

  // Custom dummy data
  dummyClasses = [this.DEFAULT_VALUE, this.CUSTOM_VALUE];
  dummyClass: string;
  dummyRoundValues = [
    {value: true, viewValue: 'Yes'},
    {value: false, viewValue: 'No'},
  ];
  dummyMean: number = 0;
  dummyRound: boolean = false;
  dummyFieldEdit = '';

  // Competitor field mapping
  isCompetitorMapping = false;
  competitors = [{value: 'supermetrics', label: 'Supermetrics'}];
  competitorSelected = 'NONE';
  competitorFields: any[] = [];
  competitorFieldsAvailable: any[] = [];

  // Competitor field editing
  competitorFieldEdit = '';
  competitorFieldEditCompetitors = {};
  competitorFieldName = '';
  competitorFieldDescription = '';
  competitorFieldNotesPublic = '';
  competitorFieldNotesPrivate = '';

  constructor(
    private store: Store,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private snackBar: MatSnackBar,
    private dialog: MatDialog
  ) {
    super();

    // Start with requested connector, or most popular connector
    const typeRequested = this.activatedRoute.snapshot.paramMap.get('id');
    this.type = typeRequested || 'facebook_ads';
    this.connector = new BehaviorSubject<string>(this.type);
    this.language = new BehaviorSubject<string>('en');
    this.competitor = new BehaviorSubject<string>('NONE');

    this.isLoadingSchema = true;
  }

  ngOnInit(): void {
    this.loaderDialog = this.dialog.open(ProgressComponent, {
      disableClose: true,
      panelClass: 'custom-loading-dialog',
    });
    // Check if user is admin
    this.user$
      .pipe(
        filter(Boolean),
        tap((user: UserModel) => (this.isAdmin = user.isAdmin)),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Get connectors
    this.connectors$
      .pipe(
        filter(state => state && state.isInitialized),
        map(state => state.collection),
        tap((connectors: ConnectorModel[]) => {
          // console.log('Connectors:', connectors);
          this.connectorsFiltered = connectors
            .filter(c => c.provider !== 'google' || connectorsGoogle.findIndex(g => g === c.type) > -1)
            .sort((a, b) => (a.title.toLowerCase() > b.title.toLowerCase() ? 1 : -1));
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Get connector schema when connector changes
    this.connector
      .pipe(
        tap((connector: string) => {
          this.type = connector;
          this.type = this.type === 'facebook_instagram_ads' ? 'facebook_ads' : this.type;
          this.isLoadingSchema = true;
          this.clearAll();
          this.dataSource = new MatTableDataSource([] as any);

          console.log('Get schema:', this.type);
          const actions = [new GetConnectorSchema(this.type), new GetConnectorSchemaInformation(this.type)];
          if (this.competitorSelected !== 'NONE') {
            actions.push(new GetConnectorSchemaCompetitor(this.type, this.competitorSelected));
          }

          this.store.dispatch(actions);
        })
      )
      .subscribe();

    // Get competitor schema when competitor changes
    this.competitor
      .pipe(
        tap((competitor: string) => {
          this.competitorSelected = competitor;

          if (this.competitorSelected !== 'NONE') {
            this.isLoadingSchema = true;
            this.clearAll();
            this.dataSource = new MatTableDataSource([] as any);

            console.log('Get competitor schema:', competitor);
            this.store.dispatch(new GetConnectorSchemaCompetitor(this.type, competitor));
          }
        })
      )
      .subscribe();

    // Build schema
    combineLatest([this.connectorState$, this.language])
      .pipe(
        map(([state, lang]) => [state.schema, state.schemaInfo, state.schemaCompetitor, lang]),
        filter((states: Array<any>) => states.every(Boolean)),
        tap(([schema, schemaInfo, schemaCompetitor, lang]: [SchemaItem[], SchemaInfo, any[], string]) => {
          // console.log('Schema:', schema);
          // console.log('Schema info:', schemaInfo);
          // console.log('Schema competitor:', schemaCompetitor);

          // Save competitor schema
          this.competitorFields = Array.from(schemaCompetitor).sort((a, b) => (a.label > b.label ? 1 : -1));

          // Build extended schema
          this.data = schema.map(originalItem => {
            // Get additional field info from the database
            const schemaInformation = schemaInfo[lang][originalItem.name];

            // Get competitors info for the field
            let competitorsInfo;
            let competitorInfoSelected;

            if (schemaInformation && schemaInformation.competitors) {
              competitorsInfo = schemaInformation.competitors;

              if (this.competitorSelected in competitorsInfo) {
                competitorInfoSelected = Object.assign({}, competitorsInfo[this.competitorSelected]) as CompetitorInfo;

                // Include competitor field label/description for search
                const competitorField = this.competitorFields.find(f => f.name === competitorInfoSelected.name);
                if (competitorField) {
                  competitorInfoSelected.label = competitorField.label;
                  competitorInfoSelected.description = competitorField.description;
                }
              }
            }

            // Build extended schema item
            return {
              ...originalItem,
              ...schemaInformation,
              type: originalItem.semantics?.semanticType,
              typeFomatted:
                originalItem.semantics &&
                originalItem.semantics.semanticType &&
                originalItem.semantics.semanticType.indexOf('CURRENCY') > -1
                  ? 'CURRENCY'
                  : originalItem.semantics?.semanticType,
              fieldType: originalItem.semantics?.conceptType,
              dependents: this.getDependents(originalItem),
              tablesList: originalItem.tables ? originalItem.tables.map(t => readableName(t)).join(', ') : '',
              joinsList: originalItem.join ? originalItem.join.map(t => readableName(t)).join(', ') : '',
              isHidden: schemaInformation?.isHidden || false,
              isAdvanced: schemaInformation?.isAdvanced || false,
              isSelected: false,
              isAvailable: true,
              isCommon: this.isCommonField(originalItem),
              competitorsInfo,
              competitorInfoSelected,
            };
          });

          this.addDependees();

          // Set language options
          this.languages = Object.keys(schemaInfo);

          // Set table options
          this.tables = [];
          for (const field of this.data) {
            for (const table of field.tables) {
              // Add or update table info
              let tableInfo = this.tables.find(t => t.value === table);

              if (!tableInfo) {
                tableInfo = {
                  value: table,
                  label: readableName(table),
                  fieldCount: 0,
                };
                this.tables.push(tableInfo);
              }

              if (!field.isHidden) {
                tableInfo.fieldCount++;
              }
            }
          }
          this.tables.sort((a, b) => (a.label <= b.label ? -1 : 1));
          this.filterTable = 'all';

          // Filter schema
          this.updateTable();
          this.updateAvailableFieldsCompetitor();

          // Show schema
          this.isLoadingSchema = false;
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
    this.loaderDialog.close();
  }

  isCommonField(item: SchemaItem): boolean {
    // PMA fields and date fields which are common to all connector tables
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
      'hour',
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
    const dependencies = new Set<string>();

    if (item.dependencies) {
      for (const dependency of item.dependencies) {
        dependencies.add(dependency);
      }
    }

    if (item.formula) {
      for (const dependency of item.formula.split(/[^a-zA-Z0-9_]/g)) {
        dependencies.add(dependency);
      }
    }

    return dependencies;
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
            } else if (data.fieldType === 'BOOLEAN') {
              return 'c';
            } else {
              return 'd';
            }
          } else {
            return 'e';
          }
        case 'competitor':
          return data.competitorInfoSelected ? data.competitorInfoSelected.label : '';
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
    this.filterFieldAttribute = 'all';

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
    this.filterFieldAttribute = 'all';

    this.updateTable();
  }

  clearSelectedFields() {
    this.data.forEach(d => (d.isSelected = false));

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
      data = this.data.filter(d => !d.isHidden);
    }

    this.fieldsCountTotal = data.length;

    // Filter on available fields
    // console.log('Filter schema (available):');
    data = data.filter(d => d.isSelected || d.isAvailable);
    this.fieldsCountAvailable = data.length;

    // Get selected fields
    const fieldsSelectedRaw = data.filter(d => d.isSelected);
    this.fieldsSelected = fieldsSelectedRaw
      .sort((a, b) => (a.fieldType >= b.fieldType ? 1 : -1))
      .map(d => d.label)
      .join(', ');
    this.fieldsCountSelected = fieldsSelectedRaw.length;

    // Filter on field type. If the user selected a metric filter, automaticallly switch the field-type filter to 'all'
    if (this.filterFieldAttribute !== 'all') {
      this.filterFieldType = 'all';
    }
    // console.log('Filter schema (field type):', this.filterFieldType);
    if (this.filterFieldType !== 'all') {
      data = data.filter(
        d =>
          d.isSelected ||
          (d.semantics && d.semantics.conceptType && d.semantics.conceptType.toLowerCase() === this.filterFieldType)
      );
    }

    // Filter on metric field type
    // console.log('Filter schema (field attribute):', this.filterFieldAttribute);
    if (this.filterFieldAttribute !== 'all') {
      data = data.filter(
        d =>
          d.isSelected ||
          (d.semantics &&
            d.semantics.conceptType.toLowerCase() === 'metric' &&
            ((this.filterFieldAttribute === 'live' && d.live) ||
              (this.filterFieldAttribute === 'lifetime' &&
                d.tables.findIndex(t => t.toLowerCase().indexOf('lifetime') !== -1) !== -1)))
      );
    }

    // Filter on table selection
    // console.log('Filter schema (table):', this.filterTable);
    if (this.filterTable !== 'all') {
      data = data.filter(d => d.isSelected || d.tables.indexOf(this.filterTable) > -1);
    }

    // Filter on seach string
    // console.log('Filter schema (search):', this.filterSearch);
    if (this.filterSearch !== '') {
      const cleanFilter = this.filterSearch.toLowerCase();

      if (this.isAdmin) {
        // Search both PMA and competitor fields for Admins
        data = data.filter(
          d =>
            (d.competitorInfoSelected &&
              [d.competitorInfoSelected.label || '', d.competitorInfoSelected.description || ''].some(
                s => s.toLowerCase().indexOf(cleanFilter) > -1
              )) ||
            d.isSelected ||
            [d.name, d.label, d.description, d.tables.join(',')].some(s => s.toLowerCase().indexOf(cleanFilter) > -1)
        );
      } else {
        // Search either competitor fields or PMA fields
        if (this.competitorSelected !== 'NONE') {
          data = data.filter(
            d =>
              d.competitorInfoSelected &&
              [d.competitorInfoSelected.label || '', d.competitorInfoSelected.description || ''].some(
                s => s.toLowerCase().indexOf(cleanFilter) > -1
              )
          );
        } else {
          data = data.filter(
            d =>
              d.isSelected ||
              [d.name, d.label, d.description, d.tables.join(',')].some(s => s.toLowerCase().indexOf(cleanFilter) > -1)
          );
        }
      }
    }

    // Update counts
    this.fieldsCountFilters = data.length;

    // Set table data
    // console.log('Data filtered:', data);
    this.dataSource = new MatTableDataSource(data as any);
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.dataSource.sortingDataAccessor = this.getSortingDataAccessor();
    this.setDataSourceColumns();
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
      this.data.forEach(f => (f.isAvailable = true));
      return;
    }

    // Get intersection of tables/joins for all selected fields
    let tables: Set<string> = new Set();

    if (fieldsSelected.length > 0) {
      fieldsSelected.forEach(field => {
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
      if (f.isSelected || (!this.isEditing && f.isHidden)) {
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
            console.log(
              'Field excluded (collection):',
              isCollectionPrefix,
              f.name,
              f.semantics.conceptType,
              f.collection
            );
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

  competitorChanged(competitor: string) {
    this.competitor.next(competitor);
  }

  changeIsEditing() {
    this.setDataSourceColumns();
  }

  setDataSourceColumns() {
    const isShowColumnCompetitor =
      this.isCompetitorMapping && this.competitorSelected !== 'NONE' && this.competitorFields.length > 0;

    if (this.isEditing) {
      this.displayedColumns = isShowColumnCompetitor
        ? this.displayedColumnsEditingWithCompetitor
        : this.displayedColumnsEditing;
    } else {
      this.displayedColumns = isShowColumnCompetitor
        ? this.displayedColumnsStandardWithCompetitor
        : this.displayedColumnsStandard;
    }
  }

  private updateSchemaField(name: string, field: string, value: any) {
    this.store.dispatch(new UpdateSchemaField(this.type, this.language.value, name, field, value)).subscribe(() => {
      this.snackBar.open('✅ Saved', null, {duration: 3000});
    });
  }

  private removeSchemaField(name: string, field: string) {
    this.store.dispatch(new RemoveSchemaField(this.type, this.language.value, name, field)).subscribe(() => {
      this.snackBar.open('✅ Saved', null, {duration: 3000});
    });
  }

  change(item: ExtendedSchemaItem, field: string, value: any) {
    // console.log('Admin edit:', item.name, field, value);

    switch (field) {
      case 'label':
        item.label = value.trim();
        break;
      case 'description':
        item.description = value.trim();
        break;
      case 'isHidden':
        item.isHidden = value;
        break;
      case 'isAdvanced':
        item.isAdvanced = value;
        break;
      case 'isPII':
        item.isPII = value;
        break;
    }

    this.updateSchemaField(item.name, field, value);
  }

  dummyEdit(field: any) {
    this.dummyFieldEdit = field.name;
    this.dummyClass = field?.dummy?.default ? this.CUSTOM_VALUE : this.DEFAULT_VALUE;
    this.dummyMean = field?.dummy?.mean;
    this.dummyRound = field?.dummy?.round;
  }

  dummyCancel() {
    this.dummyFieldEdit = '';
  }

  dummySave(field: any) {
    // If the field is not numeric and has formula, then don't save the dummy field
    if (field.formula || !['NUMERIC', 'CURRENCY'].includes(field.semantics.semanticGroup || '') || field.collection) {
      this.dummyFieldEdit = '';
      return;
    }
    // If the dummy field is not defined, then don't save the dummy field
    if (this.dummyClass === this.DEFAULT_VALUE && !field.dummy) {
      this.dummyFieldEdit = '';
      return;
    }
    if (typeof this.dummyMean !== 'number') {
      this.snackBar.open('Provide a numerical mean value', null, {duration: 3000});
      return;
    }
    if (typeof this.dummyRound !== 'boolean') {
      this.snackBar.open('Provide a boolean round value', null, {duration: 3000});
      return;
    }

    let dummyValue: DummyValue;

    if (this.dummyClass === this.DEFAULT_VALUE) {
      if (!field.dummy.default) {
        this.dummyFieldEdit = '';
        return;
      }
      dummyValue = {
        mean: field.dummy.default.mean,
        round: field.dummy.default.round,
      };
    } else if (this.dummyClass === this.CUSTOM_VALUE) {
      dummyValue = {
        mean: Number(this.dummyMean),
        round: Boolean(this.dummyRound),
      };
      if (!field.dummy) {
        dummyValue.default = {mean: 0, round: false};
      } else if (
        !field.dummy.default &&
        !(field.dummy.mean === this.dummyMean && field.dummy.round === this.dummyRound)
      ) {
        // If the custom value is not the same as the default, then don't save the custom value
        dummyValue.default = {mean: field.dummy.mean, round: field.dummy.round};
      } else if (field.dummy.default) {
        dummyValue.default = field.dummy.default;
      }
    }

    this.updateSchemaField(this.dummyFieldEdit, 'dummy', dummyValue);
    field.dummy = dummyValue;
    this.dummyFieldEdit = '';
  }

  fakerGetSubclasses() {
    if (this.fakerClass !== this.CUSTOM_VALUE && this.fakerClass !== this.DEFAULT_VALUE) {
      this.fakerSubclasses = Object.keys(faker[this.fakerClass]).filter(
        c =>
          ![...(this.fakerSubclassesExclude[this.fakerClass] ?? []), ...this.fakerDefualtSubclassesExclude].includes(c)
      );
    }
    return this.fakerSubclasses;
  }

  fakerEdit(field: any) {
    this.fakerClasses = Object.keys(faker)
      .filter(c => this.fakerClassesExclude.indexOf(c) === -1)
      .sort((a, b) => (a < b ? -1 : 1));
    this.fakerClasses.unshift(this.CUSTOM_VALUE);
    this.fakerClasses.unshift(this.DEFAULT_VALUE);

    this.fakerFieldEdit = field.name;

    if (field.faker) {
      this.fakerClass = field.faker.class;
      this.fakerSubclass = field.faker.subclass;
      this.fakerCustomCsv = field.faker.customCsv;

      if (this.fakerClass !== this.CUSTOM_VALUE && this.fakerClass !== this.DEFAULT_VALUE) {
        this.fakerSubclasses = this.fakerGetSubclasses().sort((a, b) => (a < b ? -1 : 1));
      }
    } else if (this.fakerClass === this.CUSTOM_VALUE) {
      this.fakerClass = this.fakerClasses[1];
      this.fakerCustomCsv = '';

      if (this.fakerClass !== this.CUSTOM_VALUE && this.fakerClass !== this.DEFAULT_VALUE) {
        this.fakerSubclasses = this.fakerGetSubclasses().sort((a, b) => (a < b ? -1 : 1));
        this.fakerSubclass = this.fakerSubclasses.length > 0 ? this.fakerSubclasses[0] : undefined;
      }
    } else {
      this.fakerClass = this.fakerClasses[0];
    }
  }

  fakerSetClass() {
    if (this.fakerClass !== this.CUSTOM_VALUE && this.fakerClass !== this.DEFAULT_VALUE) {
      this.fakerGetSubclasses();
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
    if (this.fakerClass === this.CUSTOM_VALUE && this.fakerCustomCsv === '') {
      this.snackBar.open('Provide custom values separated by commas', null, {duration: 3000});
      return;
    }

    if (this.fakerClass === this.DEFAULT_VALUE) {
      if (!field.faker || this.fakerFieldEdit === '') {
        this.fakerFieldEdit = '';
        return;
      }
      console.log('Faker removed:', this.type, this.language.value, this.fakerFieldEdit, 'faker');
      this.removeSchemaField(this.fakerFieldEdit, 'faker');
      delete field.faker;
      this.fakerFieldEdit = '';
      return;
    }

    const fakerValue = {
      class: this.fakerClass,
      subclass: this.fakerSubclass || this.CUSTOM_VALUE,
      customCsv: this.fakerCustomCsv,
    };

    console.log('Faker save:', this.type, this.language.value, this.fakerFieldEdit, 'faker', fakerValue);
    this.updateSchemaField(this.fakerFieldEdit, 'faker', fakerValue);

    field.faker = fakerValue;

    this.fakerFieldEdit = '';
  }

  fakerTest() {
    console.log('Faker functions:', Object.keys(faker));
    console.log('Faker functions animal:', Object.keys(faker.animal));

    const randomName = faker.person.fullName(); // Rowan Nikolaus
    const randomEmail = faker.internet.email(); // Kassandra.Haley@erich.biz
    const randomCard = faker.finance.creditCardNumber(); // random card number
    console.log('Faker test:', randomName, randomEmail, randomCard);
  }

  competitorEdit(field: any) {
    this.competitorFieldEdit = field.name;
    this.competitorFieldEditCompetitors = Object.assign({}, field.competitorsInfo) || {};

    if (field.competitorInfoSelected) {
      this.competitorFieldName = field.competitorInfoSelected.name;
      this.competitorFieldDescription = field.competitorInfoSelected.description;
      this.competitorFieldNotesPublic = field.competitorInfoSelected.notesPublic;
      this.competitorFieldNotesPrivate = field.competitorInfoSelected.notesPrivate;
    } else {
      this.competitorFieldName = '';
      this.competitorFieldDescription = '';
      this.competitorFieldNotesPublic = '';
      this.competitorFieldNotesPrivate = '';
    }
  }

  competitorFieldSelected() {
    // Set field description
    const competitorField = this.competitorFields.find(f => f.name === this.competitorFieldName);
    if (competitorField) {
      this.competitorFieldDescription = competitorField.description;
    }
  }

  competitorCancel() {
    this.competitorFieldEdit = '';
  }

  competitorSave(field: any) {
    if (this.competitorFieldName === 'NONE') {
      // Remove competitor field
      delete this.competitorFieldEditCompetitors[this.competitorSelected];

      // Update field in database
      // console.log('Competitor save:', this.type, this.language.value, this.competitorFieldEdit, 'competitors', this.competitorFieldEditCompetitors);
      this.updateSchemaField(this.competitorFieldEdit, 'competitors', this.competitorFieldEditCompetitors);

      // Update field locally
      field.competitorInfoSelected = null;
      field.competitorsInfo = this.competitorFieldEditCompetitors;
    } else {
      // Update competitor field
      const competitorInfo = {
        name: this.competitorFieldName,
        notesPublic: this.competitorFieldNotesPublic,
        notesPrivate: this.competitorFieldNotesPrivate,
      } as CompetitorInfo;

      this.competitorFieldEditCompetitors[this.competitorSelected] = competitorInfo;

      // Update field in database
      // console.log('Competitor save:', this.type, this.language.value, this.competitorFieldEdit, 'competitors', this.competitorFieldEditCompetitors);
      this.updateSchemaField(this.competitorFieldEdit, 'competitors', this.competitorFieldEditCompetitors);

      // Update field locally, including the competitor field label
      const competitorInfoWithLabel = Object.assign({}, competitorInfo);
      const competitorField = this.competitorFields.find(f => f.name === this.competitorFieldName);
      if (competitorField) {
        competitorInfoWithLabel.label = competitorField.label;
        competitorInfoWithLabel.description = competitorField.description;

        this.competitorFieldEditCompetitors[this.competitorSelected] = competitorInfoWithLabel;
      }

      field.competitorInfoSelected = competitorInfoWithLabel;
      field.competitorsInfo = this.competitorFieldEditCompetitors;
    }

    this.updateAvailableFieldsCompetitor();

    // Done editing
    this.competitorFieldEdit = '';
  }

  competitorTooltip(item: any) {
    if (this.isAdmin) {
      return (
        'Notes public: ' +
        item.competitorInfoSelected.notesPublic +
        '\n\nNotes private: ' +
        item.competitorInfoSelected.notesPrivate
      );
    } else {
      return 'Notes: ' + item.competitorInfoSelected.notesPublic;
    }
  }

  updateAvailableFieldsCompetitor() {
    // Update set of competitor fields not already mapped to PMA fields
    this.competitorFieldsAvailable = this.competitorFields.filter(
      f => this.data.findIndex(d => d.competitorInfoSelected && d.competitorInfoSelected.name === f.name) === -1
    );
  }

  competitorFieldIsAvailable(name: string): boolean {
    return this.competitorFieldsAvailable.findIndex(f => f.name === name) !== -1;
  }

  chunkArrayBuffer(arrayBuffer, chunkSize) {
    const chunks = [];

    // Calculate the number of chunks
    let numOfChunks = Math.ceil(arrayBuffer.byteLength / chunkSize);

    for (let i = 0; i < numOfChunks; i++) {
      let start = i * chunkSize;
      let end = Math.min(start + chunkSize, arrayBuffer.byteLength);

      // Slice the buffer
      let chunk = arrayBuffer.slice(start, end);

      // Add to the chunks array
      chunks.push(chunk);
    }

    return chunks;
  }

  exportToCsv(): void {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Schema Data');

    // headers
    const headers = ['Label', 'Description', 'FieldType', 'DataType', 'TablesList', 'JoinsList'];
    worksheet.addRow(headers);

    worksheet.columns = [
      {header: 'Label', key: 'label', width: 20},
      {header: 'Description', key: 'description', width: 50},
      {header: 'FieldType', key: 'fieldType', width: 15},
      {header: 'DataType', key: 'typeFomatted', width: 15},
      {header: 'TablesList', key: 'tablesList', width: 30},
      {header: 'JoinsList', key: 'joinsList', width: 30},
    ];
    worksheet.addRows(this.dataSource.filteredData);

    // Customize cell styles
    worksheet.getRow(1).font = {bold: true};
    worksheet.getColumn('A').font = {bold: true};
    worksheet.getColumn('A').alignment = {vertical: 'middle'};
    worksheet.getColumn('B').alignment = {vertical: 'top'};
    worksheet.getColumn('C').alignment = {vertical: 'middle'};
    worksheet.getColumn('D').alignment = {vertical: 'middle'};
    worksheet.getColumn('E').alignment = {vertical: 'middle'};
    worksheet.getColumn('F').alignment = {vertical: 'middle'};
    worksheet.getColumn('A').alignment = {wrapText: true};
    worksheet.getColumn('B').alignment = {wrapText: true};
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: {argb: '00cc99'}, // Background color
    };

    // Save the workbook
    workbook.csv
      .writeBuffer()
      .then((data: ArrayBuffer) => {
        const blob = new Blob(this.chunkArrayBuffer(data, 5120), {
          type: 'text/csv',
        });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'schema_data.csv';
        a.click();
        window.URL.revokeObjectURL(url);
      })
      .catch(error => {
        this.store.dispatch(new DisplayError(error));
      });
  }

  exportToPdf(): void {
    const doc = new jsPDF();
    const data = this.dataSource.filteredData.map(item => [
      item.label,
      item.description,
      item.fieldType,
      item.dataType,
      item.tablesList,
      item.joinsList,
    ]);

    autoTable(doc, {
      head: [['Label', 'Description', 'FieldType', 'DataType', 'TablesList', 'JoinsList']],
      body: data,
      startY: 20, // Y position from the top of the page
      theme: 'grid', // 'striped', 'grid', 'plain', 'css', 'grid' or 'striped'
      styles: {
        cellPadding: 1,
        fontSize: 10,
        fontStyle: 'normal',
        overflow: 'linebreak',
      },
      columnStyles: {
        0: {fontStyle: 'bold', cellWidth: 30},
        2: {halign: 'center'},
        3: {halign: 'center'},
      },
      margin: {top: 20}, // Margin top
    });
    try {
      doc.save('schema_data.pdf');
    } catch (error) {
      this.store.dispatch(new DisplayError(error));
    }
  }
}
