import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {SQLAccount, SQLOAuthProvider} from './sql.oauth';
import {Request} from 'express';
import {toShortISO} from "../../../../shared/utils/date/date";
import {SQLGenerator} from "../../services/sql-database/sql-database.service.utils";
import {buildPostColumns, buildPreColumns, DBColumn} from "../../utils/schema-maker/schema-maker";
import {readableName} from "../../../../shared/utils/snake-to-camel/readable-name";

type SQLType = 'data';

export interface SQLReportDataConfig extends ReportDataConfig {
    type: SQLType;
    database: string;
    query: string;
}

export class SQLConnector extends DataConnector<SQLAccount, SQLOAuthProvider, SQLReportDataConfig> {
    dontFetch = new Set<SQLType>(['data']);

    dateRangeSensitive = {data: Infinity};

    dataStudioConfig = {
        appsScriptId: '1XO2tul-WPqIztNyyO5d8J1T394FXsVHy_lRqoTtTTV_G6beT6n16LAr9',
        deploymentId: 'AKfycbxN1ZTagCV5oln9Zca99pJB-nG8_G5txur2tbw5Vzh5YX07h6VpFVVx9rGtpwovusUQ',
        templateId: '53756dc0-97fe-439e-9b64-84db3599a704' // TODO
    };

    reportTypes: SQLType[] = ['data'];

    constructor() {
        super('sql', new SQLOAuthProvider());
        this.init();
    }

    columnType(values: any[]) {
        const cleanValues = values.filter(Boolean); // Remove nulls, undefined, empty string

        // unknown case
        if (cleanValues.length === 0) {
            return 'text';
        }

        // date cases
        if (cleanValues[0] instanceof Date) {
            if (cleanValues.every(d => d.getTime() % (1000 * 60 * 60 * 24) === 0)) { // Just date no time
                return 'date';
            }
            return 'datetime';
        }

        // other cases
        switch (typeof cleanValues[0]) {
            case 'number':
                if (cleanValues.every(n => Number.isInteger(n))) {
                    return 'bigint';
                }
                return 'double';
            case 'string':
                return 'text';
            case 'boolean':
                return 'bigint';
            default:
                return 'text';
        }
    }

    async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
        let schema: SchemaItem[] = [];

        if (req && 'accountSnapshot' in req) {
            const account = await this.provider.getAccount(req.accountSnapshot);
            const dateRange = {
                start: new Date(req.query.start as string),
                end: new Date(req.query.end as string)
            };

            // build schema from report
            const report: any[] = (await this.reportData(account, dateRange, {
                ...this.getReqConfig(req),
                type: 'data'
            })).data;

            const tables = ['data'];
            const columns = SQLGenerator.collectColumns(report);
            const dbColumns: DBColumn[] = [...columns].map(c => ({
                name: c,
                label: readableName(c),
                tables,
                dataType: this.columnType(report.map(r => r[c])),
                comments: new Set(['live']),
            }));

            const builtColumns = this.schemaMaker.buildColumns(dbColumns);
            builtColumns.forEach(c => c.description = '');

            schema = schema
                .concat(buildPreColumns(tables))
                .concat(builtColumns as SchemaItem[])
                .concat(buildPostColumns(tables));
        }

        return schema;
    }

    async accountConfig(account: SQLAccount): Promise<ConfigItem[]> {
        const connection = await this.provider.connect(account.token);
        const databases: string[] = await connection.listDatabases();

        return [{
            type: 'INFO_LIST',
            name: 'sqlQueryInstructions',
            displayName: 'Write SQL Query',
            options: [{
                label: 'Use $start$ for start date and $end$ for end date instead of using fixed dates. We will replace them with the Data Studio report date range values.',
                value: ''
            }]
        }, {
            type: 'SELECT_SINGLE',
            name: 'database',
            displayName: 'Database',
            helpText: 'Select the database you want to report on',
            options: databases.map(a => ({label: a, value: a}))
        }, {
            type: 'TEXTINPUT',
            name: 'query',
            displayName: 'SQL Query',
            helpText: 'SELECT * FROM table_name WHERE date BETWEEN $start$ AND $end$'
        }];
    }

    async reportData(account: SQLAccount, dateRange: DateRange, config: SQLReportDataConfig): Promise<DataResponse> {
        const connection = await this.provider.connect(account.token, {database: config.database});

        switch (config.type) {
            case 'data':
                const query = config.query
                    .replace('$start$', `"${toShortISO(dateRange.start)}"`)
                    .replace('$end$', `"${toShortISO(dateRange.end)} 23:59:59"`);
                const report = await connection.query(query);

                return new DataResponse(report);
            default:
                throw new Error('Must supply type');
        }
    }
}
