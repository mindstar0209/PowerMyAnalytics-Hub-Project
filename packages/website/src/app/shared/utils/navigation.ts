// Website navigation

export interface NavItem {
  titleKey: string;
  textKey: string;
  route: string;
  iconImage?: string;
  icon?: string;
  image: string;
  isAdmin?: boolean;
  isEnterprise?: boolean;
}

export interface NavItemGroup {
  groupTitleKey: string;
  groupIcon: string;
  groupRoute: string;
  groupRouteNav: string;
  groupRouteIsOrganization: boolean;
  groupItems: NavItem[];
  isAdmin?: boolean;
}

export const menuGroups: NavItemGroup[] = [
  {
    groupTitleKey: 'overview',
    groupIcon: 'dashboard',
    groupRoute: 'overview',
    groupRouteNav: '',
    groupRouteIsOrganization: true,
    groupItems: []
  },
  {
    groupTitleKey: 'reports',
    groupIcon: 'analytics',
    groupRoute: 'integrations',
    groupRouteNav: 'reports',
    groupRouteIsOrganization: true,
    groupItems: [
      {
        titleKey: 'reports.dataStudio',
        route: 'google-data-studio',
        iconImage: 'google-data-studio.png',
        image: 'data-studio.svg',
        textKey: 'reportsDataStudio'
      },
      {
        titleKey: 'reports.googleSheets',
        route: 'google-sheets',
        iconImage: 'google-sheets.png',
        image: 'google-sheets.png',
        textKey: 'reportsGoogleSheets'
      },
      {
        titleKey: 'reports.excel',
        route: 'excel',
        iconImage: 'excel.png',
        image: 'excel.png',
        textKey: 'reportsExcel'
      },
      {
        titleKey: 'reports.dataExplorer',
        route: 'explorer',
        iconImage: '',
        icon: 'explore',
        image: 'tools-explorer.svg',
        textKey: 'dataExplorer'
      }
    ]
  },
  {
    groupTitleKey: 'sources',
    groupIcon: 'layers',
    groupRoute: 'sources',
    groupRouteNav: '',
    groupRouteIsOrganization: true,
    groupItems: []
  },
  {
    groupTitleKey: 'exports',
    groupIcon: 'exit_to_app',
    groupRoute: 'integrations',
    groupRouteNav: 'exports',
    groupRouteIsOrganization: true,
    groupItems: [
      {
        titleKey: 'exports.googleAnalytics',
        route: 'google-analytics',
        iconImage: 'google-analytics.png',
        image: 'export-ga.svg',
        textKey: 'googleAnalytics'
      },
      {
        titleKey: 'exports.sql',
        route: 'sql',
        iconImage: 'sql.png',
        image: 'export-sql.svg',
        textKey: 'sql',
        isEnterprise: true
      },
      {
        titleKey: 'exports.bigQuery',
        route: 'exports',
        iconImage: 'bigquery.svg',
        image: 'export-bigquery.svg',
        textKey: 'bigQuery',
        isEnterprise: true
      },
      {
        titleKey: 'exports.ftp',
        route: 'exports',
        iconImage: 'ftp.png',
        image: 'export-bigquery.svg',
        textKey: 'ftp',
        isEnterprise: true
      },
      {
        titleKey: 'exports.api',
        route: 'api',
        icon: 'api',
        image: 'export-api.svg',
        textKey: 'api',
        isEnterprise: true
      }
    ]
  },
  {
    groupTitleKey: 'tools',
    groupIcon: 'construction',
    groupRoute: 'resources',
    groupRouteNav: 'tools',
    groupRouteIsOrganization: false,
    groupItems: [
      {
        titleKey: 'tools.templates',
        route: 'templates',
        icon: 'analytics',
        image: 'tools-templates.svg',
        textKey: 'templates'
      },
      {
        titleKey: 'tools.schemaExplorer',
        route: 'schema',
        icon: 'schema',
        image: 'tools-schema.svg',
        textKey: 'schema'
      },
      {
        titleKey: 'tools.plans',
        route: 'plans',
        icon: 'credit_card',
        image: '',
        textKey: ''
      },
      {
        titleKey: 'tools.downtimeMonitor',
        route: 'status',
        icon: 'health_and_safety',
        image: 'tools-downtime.svg',
        textKey: 'downtime',
        isAdmin: true,
      },
      {
        titleKey: 'tools.emails',
        route: 'emails',
        icon: 'email',
        image: '',
        textKey: '',
        isAdmin: true,
      }
    ]
  }
];
