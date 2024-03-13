import {Request, Response} from 'express';
import {UsersService} from '../../services/users.service';
import {
  OrganizationDocument,
  OrganizationDocumentBilling,
  OrganizationDocumentConnection,
  OrganizationDocumentSQLDatabase,
  OrganizationLookup,
  OrganizationModel,
} from '../../../../shared/types/organization';
import {admin} from '../../firebase';
import {SubscriptionsService} from '../../services/subscriptions/zoho.service';
import {InvitationsService} from '../../services/invitations.service';
import {encrypt} from '../../utils/encryption/encryption';
import {SQLDatabaseService} from '../../services/sql-database/sql-database.service';
import {accountsService, organizationsService, sql, subscriptionService} from '../../services';
import {BadRequestError} from '../../utils/errors/errors';
import {hourTime, toShortISO} from '../../../../shared/utils/date/date';
import {tasker, ProvidersList} from '../../connectors';
import {escapeDBString} from '../../utils/escape-db-string/escape-db-string';
import {GoogleAccount} from '../../connectors/google/google.oauth';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {cachedMethod} from '../../../../shared/utils/cached-method/cached-method';
import fetch from 'node-fetch';

export class OrganizationsController {
  private static collection = admin.firestore().collection('organizations');

  /**
   * Invite a user to the organization using their email address
   * @param req
   * @param res
   */
  static async invite(req: Request, res: Response) {
    const organization = req.organizationSnapshot;
    console.log('Invite to organization', organization.get('name'));
    const inviter = req.userSnapshot;
    const role = req.body.role;

    try {
      // Does the user exist?
      const user = await UsersService.getByEmail(req.body.email);

      if (req.organizationSnapshot.get('users')[user.id]) {
        return res.status(400).send({message: 'user_already_exists'});
      }

      await InvitationsService.inviteNotification(organization, user, role);
    } catch (e) {
      // If user doesn't exist
      await InvitationsService.createInvitation(organization.id, req.body.email, role);
    } finally {
      await InvitationsService.inviteEmail(organization, inviter, req.body.email);
    }

    return res.sendStatus(204);
  }

  static async inviteIsGoogle(req: Request, res: Response) {
    // Determine whether the invitation email is a Google account using Google's DNS API: https://developers.google.com/speed/public-dns/docs/doh/json
    let isGoogle = false;

    if (req.query.email) {
      const emailParts = (req.query.email as string).split('@');
      if (emailParts.length === 2) {
        const emailDomain = encodeURIComponent(emailParts[1]);
        const url = `https://dns.google.com/resolve?name=${emailDomain}&type=MX`;
        // console.log('Request:', url);

        const req = await fetch(url);
        if (req.status === 200) {
          const json = await req.json();
          // console.log('Response:', json);

          if ('Status' in json && json.Status == 0 && 'Answer' in json && Array.isArray(json.Answer)) {
            const dnsGoogle = json.Answer.find((mx: any) => (mx.data as string).toLowerCase().indexOf('google') > -1);
            isGoogle = dnsGoogle ? true : false;
            // console.log('Google MX:', dnsGoogle);
          }
        }
      }
    }

    return res.json({isGoogle});
  }

  /**
   * List organizations a user belongs to
   * @param req
   * @param res
   */
  static async list(req: Request, res: Response) {
    let docs: any[] = [];
    if (req.uid) {
      // User Authorization, including User API key - user could have access for multiple organizations
      const query: admin.firestore.Query = OrganizationsController.collection.where(`users.${req.uid}`, '>', '');
      const importsSnapshot = await query.get();

      if (importsSnapshot.empty) {
        return [];
      }

      // Sort alphabetically with inactive organizations last
      docs = importsSnapshot.docs
        .map(doc => ({id: doc.id, ...doc.data()} as OrganizationModel))
        .sort((org1, org2) => {
          if (
            !SubscriptionsService.isActive(org1.billing.status) &&
            SubscriptionsService.isActive(org2.billing.status)
          ) {
            return 1;
          } else if (
            SubscriptionsService.isActive(org1.billing.status) &&
            !SubscriptionsService.isActive(org2.billing.status)
          ) {
            return -1;
          } else if (!org1.name || !org2.name) {
            return Number(Boolean(org2.name)) - Number(Boolean(org1.name));
          } else {
            return org1.name.toLowerCase() < org2.name.toLowerCase()
              ? -1
              : org1.name.toLowerCase() > org2.name.toLowerCase()
              ? 1
              : 0;
          }
        });
    } else if (req.tokenSnapshot) {
      // Organization API key - access only for one organization
      const organizationRef: FirebaseFirestore.DocumentReference = req.tokenSnapshot.get('organization');
      const organizationId = organizationRef.id;
      const organizationSnapshot = await organizationsService.organizationRef(organizationId).get();
      const organization = organizationSnapshot.data();

      docs = [{id: organizationId, ...organization}];
    }

    const publicDocs = docs.map(doc => ({
      id: doc.id,
      // @ts-ignore
      name: 'New Organization',
      ...organizationsService.getPublicData(doc),
    }));
    return res.json(publicDocs);
  }

  /**
   * Get organization list for lookup
   * @param req
   * @param res
   */
  static async listLookup(req: Request, res: Response) {
    const group = req.params.group || 'standard'; // 'standard' | 'extended'
    const lookupCache = 'lookup-' + group;
    const isCache = req.query.nocache ? false : true;

    const lookup = await cachedMethod<OrganizationLookup[]>(
      lookupCache,
      async () => OrganizationsController.listLookupFetch(group),
      isCache ? 6 * hourTime : 0
    );
    return res.json(lookup);
  }

  static async listLookupFetch(group: string) {
    const statusStandard = ['live', 'trial', 'paused', 'unpaid', 'dunning'];
    const statusCancelled = ['cancelled', 'cancelled_from_dunning'];

    const recent = new Date();
    const recentDays = group === 'standard' ? 30 : 90;
    recent.setDate(recent.getDate() - recentDays);

    const [orgsActive, orgsTrialExpired] = await Promise.all([
      admin
        .firestore()
        .collection('organizations')
        .where('billing.status', 'in', group === 'standard' ? statusStandard : statusCancelled)
        .get(),
      admin
        .firestore()
        .collection('organizations')
        .where('billing.status', '==', 'trial_expired')
        .where('createdAt', '>', recent)
        .get(),
    ]);

    if (orgsActive.empty && orgsTrialExpired.empty) {
      return [];
    }

    const docsLookupActive: OrganizationLookup[] = orgsActive.docs.map(
      doc => organizationsService.getLookupData(doc) as OrganizationLookup
    );
    const docsLookupTrialExpired: OrganizationLookup[] = orgsTrialExpired.docs.map(
      doc => organizationsService.getLookupData(doc) as OrganizationLookup
    );
    const docsLookup = docsLookupActive.concat(docsLookupTrialExpired);

    return docsLookup;
  }

  /**
   * List accounts in organization of type
   * @param req
   * @param res
   */
  static async listAccounts(req: Request, res: Response) {
    const organization = req.organizationSnapshot.data() as OrganizationDocument;

    let accounts: OrganizationDocumentConnection[] = Array.from(
      new Map(Object.entries(organization.connections)).values()
    );

    if (req.params.provider) {
      accounts = accounts.filter(a => a.type === req.params.provider);
    }

    return res.json(
      accounts.map(a => ({
        ...a.data,
        id: a.ref.id,
      }))
    );
  }

  /**
   * Manage billing page
   * @param req
   * @param res
   */
  static async manageBilling(req: Request, res: Response) {
    const billing: OrganizationDocumentBilling = req.organizationSnapshot.get('billing');

    const addons = await organizationsService.getZohoAddons(billing);

    return res.send({url: await subscriptionService.getManageUrl(billing, req.organizationSnapshot, addons)});
  }

  /**
   * Update SQL connection
   */
  static async updateSQLDetails(req: Request, res: Response) {
    const {host, port, database, user, password /*, ssl*/} = req.body;

    const sqlDatabase: OrganizationDocumentSQLDatabase = {
      host,
      port,
      user,
      password: encrypt(password) /*, ssl*/,
    } as any;

    const orgId = req.organizationSnapshot.ref.id;
    let orgSql: SQLDatabaseService;
    try {
      orgSql = await SQLDatabaseService.fromOrganizationSQL(sqlDatabase, orgId, true);
    } catch (e) {
      console.log(e);
      if (e.code === 'ENOTFOUND') {
        throw new BadRequestError('Could not connect to MySQL Database Host');
      } else if (e.code === 'ER_ACCESS_DENIED_ERROR') {
        throw new BadRequestError('Access Denied for given credentials');
      } else if (e.code === 'ER_SPECIFIC_ACCESS_DENIED_ERROR') {
        throw new BadRequestError(
          "Could not set global database flag. Please elevate this user's permissions OR set `max_allowed_packet = 536870912`"
        );
      } else {
        throw new BadRequestError('Unknown error - ' + e.message);
      }
    }

    try {
      await orgSql.query(
        'CREATE DATABASE IF NOT EXISTS `' + database + '` CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci'
      );
    } catch (e) {
      throw new BadRequestError('Could not create database. Missing write permission.');
    }

    sqlDatabase.database = database;
    await req.organizationSnapshot.ref.update({sqlDatabase});
    await orgSql.destroy();

    // Create schema syncing task
    const initTasks = [
      {
        refId: orgId,
        type: 'sql_integration',
        subType: 'sync_schema',
        dates: {start: new Date(), end: new Date(), exclusive: false},
        priority: true,
      },
    ];
    await tasker.create(initTasks);

    res.status(201).send('');
  }

  static async updateUsage(req: Request, res: Response) {
    const today = toShortISO(new Date());

    const usageKeysEscaped = req.body.usageKeys.map((k: string) => escapeDBString(k));

    await Promise.all([
      organizationsService.updateUsage(
        req.organizationSnapshot.id,
        req.accountSnapshot.id,
        req.body.type,
        usageKeysEscaped,
        req.body.usageNames,
        today
      ),
      accountsService.updateUsage(req.accountSnapshot.id, req.body.type, usageKeysEscaped, req.body.usageNames, today),
    ]);

    res.status(201).send('');
  }

  static async removeUsage(req: Request, res: Response) {
    // Escape usage keys
    const usageData = req.body.usage;
    const usageDataEscaped = usageData.map((usageData: any) => {
      return {
        type: usageData.type,
        accountId: usageData.accountId,
        usageKey: escapeDBString(usageData.usageKey),
        usageName: usageData.usageName,
      };
    });

    await organizationsService.removeUsage(req.organizationSnapshot.id, usageDataEscaped);

    res.status(201).send('');
  }

  static async getIntegrationStatus(req: Request, res: Response) {
    const organization = req.organizationSnapshot.data() as OrganizationDocument;

    if (organization.integrations && Object.keys(organization.integrations).indexOf(req.params.integrationType) > -1) {
      res.json(organization.integrations[req.params.integrationType].status as string);
    } else {
      throw new BadRequestError('Organization does not have this integration');
    }
  }

  static async accountJobs(req: Request, res: Response) {
    const connector = [
      req.query.connector,
      `connectors-${(req.query.connector as string).replace(/_/g, '-')}-scheduler`,
    ];
    const accountId = req.accountSnapshot.id;

    // Google My Business tasks are created in the account level, not the organization level;
    let usageKey = req.query.key as string;
    if (connector.includes('google_mybusiness')) {
      const myBusinessAccounts =
        (req.accountSnapshot.get('myBusinessAccounts') as GoogleAccount['myBusinessAccounts']) || [];
      const relevantAccount = myBusinessAccounts.find((a: any) => usageKey in a.locations);
      if (!relevantAccount) {
        // This should not happen
        throw new Error('Location does not belong to any account');
      }
      usageKey = relevantAccount.id;
    }

    const querySearch = `%${usageKey}%`;
    const query =
      'SELECT `date`, `start`, `end`, `subType`, `finishDate`, `status` FROM `pma-meta`.`jobs` WHERE refId = ? AND type IN ? AND subType NOT IN ("config", "coverage", "report") AND `query` LIKE ? ORDER BY `jobs`.`id` DESC';
    const rows = await sql.query(query, [[accountId], [connector], [querySearch]]);

    res.json(rows);
  }

  static async accountScopes(req: Request, res: Response) {
    let scopes: Dictionary<{label: string; isAuthorized: boolean}> = {};
    const type = req.accountSnapshot.get('type');

    const provider = ProvidersList.find(c => c.type === type);
    if (provider) {
      scopes = await provider.getScopes(req.accountSnapshot);
    }

    res.json(scopes);
  }

  static async getOrganizationStats(req: Request, res: Response) {
    // Get database stats for the organization
    let jobsCount = 0;
    const databaseSize = 0;

    // Get a count of jobs for the organization in the last week
    const connections = await req.organizationSnapshot.get('connections');

    if (Object.keys(connections).length > 0) {
      const accountIds = Object.keys(connections)
        .map(id => `'${id}'`)
        .join(',');
      const query =
        'SELECT SUM(jobsCount) as count FROM `pma-meta`.`jobs_count` WHERE date > DATE_SUB(DATE(NOW()), INTERVAL 2 DAY) and refId in (' +
        accountIds +
        ')';
      const rows = await sql.query(query);

      if (rows.length > 0) {
        jobsCount = rows[0].count;
      }
    }

    res.set('Cache-Control', 'public, max-age=600');
    res.json({jobsCount, databaseSize});
  }

  static async getHistoricUsage(req: Request, res: Response) {
    // Get account usage on a particular date from logs
    const usageHistoric = await organizationsService.getHistoricUsage(req.organizationSnapshot.id, req.params.date);
    return res.json(usageHistoric);
  }

  static async getZohoRequests(req: Request, res: Response) {
    // Get Zoho requests for the organization
    const query =
      'SELECT * FROM `pma-meta`.`zoho` WHERE updateType = "to-zoho" and organizationId LIKE ? ORDER BY id DESC LIMIT 200';
    const rows = await sql.query(query, [[req.organizationSnapshot.id]]);
    res.json(rows);
  }
}
