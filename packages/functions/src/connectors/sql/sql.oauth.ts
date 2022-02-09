import * as oauth2 from 'simple-oauth2';
import * as mysql from 'mysql';
import * as mssql from 'mssql';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorCredentialsOAuthProvider, OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {decrypt, encrypt} from '../../utils/encryption/encryption';
import {BadRequestError} from '../../utils/errors/errors';
import md5 = require('js-md5');

export interface SQLAccount extends ProviderAccountDocument {
    token: {
        type: 'MYSQL' | 'MSSQL';
        host: string;
        port: number;
        user: string;
        password: string;
        name: string;
    };
}

export interface Database {
    connect(token: SQLAccount['token'], config?: any): Promise<void>;

    end(): void;

    query(rawSql: string): Promise<any[]>;

    listDatabases(): Promise<string[]>;
}

export class MYSQLDatabase implements Database {
    private connection!: mysql.Connection;
    readonly config: any;

    constructor(config = {}) {
        this.config = config;
    }

    async connect(token: SQLAccount['token']) {
        this.connection = mysql.createConnection({
            host: token.host,
            port: token.port,
            user: token.user,
            password: decrypt(token.password),
            ...this.config
        });

        // End connections on process exit. Not clear if necessary, but keep for good sake.
        process.on('exit', this.end.bind(this));
    }

    end(): void {
        if (this.connection.state === 'disconnected') {
            return;
        }
        this.connection.end();
    }

    query(rawSql: string): Promise<any[]> {
        return new Promise((resolve, reject) => {
            this.connection.query(rawSql, function (error, results, fields) {
                console.error(error);
                if (error) reject(new BadRequestError(error.sqlMessage));
                resolve(results);
            });
        });
    }

    async listDatabases(): Promise<string[]> {
        const databases = await this.query('SELECT `schema_name` from INFORMATION_SCHEMA.SCHEMATA  WHERE `schema_name` NOT IN(\'information_schema\', \'mysql\', \'performance_schema\');');
        return databases.map((s: any) => s.schema_name);
    }
}

export class MSSQLDatabase implements Database {
    private connection!: mssql.ConnectionPool;
    readonly config: any;

    constructor(config: any) {
        this.config = config;
    }

    async connect(token: SQLAccount['token']) {
        this.connection = await mssql.connect({
            server: `${token.host},${token.port}`,
            user: token.user,
            password: decrypt(token.password),
            parseJSON: true,
            ...this.config
        });

        // End connections on process exit. Not clear if necessary, but keep for good sake.
        process.on('exit', this.end.bind(this));
    }

    async end(): Promise<void> {
        if (this.connection.connected) {
            await this.connection.close();
        }
    }

    async query(rawSql: string): Promise<any[]> {
        const res = await this.connection.query`${rawSql}`;
        return res.recordset;
    }

    async listDatabases(): Promise<string[]> {
        const databases = await this.query('SELECT name FROM sys.databases;');
        return databases.map((s: any) => s.name);
    }
}

export class SQLOAuthProvider extends ConnectorCredentialsOAuthProvider<SQLAccount> {
    title = 'SQL';
    color = {base: '#0078D4', contrast: 'white'};

    providerDetails = new OAuthDetailsProvider(this, [
        {
            type: 'INFO_LIST',
            name: 'sqlInstructions',
            displayName: 'Connect your SQL Server',
            options: []
        },
        {
            type: 'SELECT_SINGLE',
            name: 'type',
            displayName: 'Type',
            helpText: 'Select the type of your SQL server',
            options: ['MYSQL', 'MSSQL'].map(o => ({label: o, value: o}))
        },
        {
            type: 'TEXTINPUT',
            name: 'host',
            displayName: 'Host (IP/Domain)',
            helpText: 'Your SQL server Host, could be IP or Host name'
        },
        {
            type: 'TEXTINPUT',
            name: 'port',
            displayName: 'Port',
            helpText: 'Default 3306 for MYSQL, 1433 for MSSQL'
        },
        {
            type: 'INFO',
            name: 'sqlUserInstructions',
            displayName: 'For security reasons, please use read-only user.',
        },
        {
            type: 'TEXTINPUT',
            name: 'user',
            displayName: 'Username',
            helpText: 'Your Username'
        },
        {
            type: 'TEXTINPUT',
            name: 'password',
            displayName: 'Password',
            helpText: 'Your Password'
        },
        {
            type: 'TEXTINPUT',
            name: 'name',
            displayName: 'Name',
            helpText: 'Give your SQL server a nickname'
        }
    ]);

    constructor() {
        super('sql', {} as any);
    }

    async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
        console.log('code', code);

        const password = encrypt(code.password);
        const token = {
            type: code.type,
            host: code.host,
            port: code.port,
            user: code.user,
            password: password,
            name: code.name
        };
        return this.simpleOAuth2Client.accessToken.create(token);
    }

    async connect(token: SQLAccount['token'], config = {}): Promise<Database> {
        let database: Database;

        switch (token.type) {
            case 'MYSQL':
                database = new MYSQLDatabase(config);
                break;
            case 'MSSQL':
                database = new MSSQLDatabase(config);
                break;
            default:
                throw new BadRequestError('Should\'t get here');
        }

        await database.connect(token);
        return database;
    }

    async account(token: SQLAccount['token']) {
        // connect to validate keys
        await this.connect(token);

        return {
            id: md5(token.host + token.user + token.port),
            name: `${token.name} (${token.host})`,
            email: null,
            photoURL: null
        };
    }
}
