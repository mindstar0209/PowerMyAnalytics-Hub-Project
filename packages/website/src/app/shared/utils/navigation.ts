// Website navigation

export interface NavItem {
  titleKey: string;
  textKey: string;
  route: string;
  iconImage?: string;
  icon?: string;
  symbol?: string;
  image: string;
  isAdmin?: boolean;
  isEnterprise?: boolean;
}

export interface NavItemGroup {
  groupTitleKey: string;
  groupIcon?: string;
  groupIconImage?: string;
  groupRoute: string;
  groupRouteNav: string;
  groupRouteIsOrganization: boolean;
  groupItems: NavItem[];
  isAdmin?: boolean;
}

export const menuGroups: NavItemGroup[] = [
  {
    groupTitleKey: 'overview',
    // groupIcon: 'dashboard',
    groupIconImage: 'icon_overview.svg',
    groupRoute: 'overview',
    groupRouteNav: '',
    groupRouteIsOrganization: true,
    groupItems: [],
  },
  {
    groupTitleKey: 'sources',
    // groupIcon: 'layers',
    groupIconImage: 'icon_sources.svg',
    groupRoute: 'sources',
    groupRouteNav: '',
    groupRouteIsOrganization: true,
    groupItems: [],
  },
  {
    groupTitleKey: 'reports',
    // groupIcon: 'analytics',
    groupIconImage: 'icon_reports.svg',
    groupRoute: 'integrations',
    groupRouteNav: 'reports',
    groupRouteIsOrganization: true,
    groupItems: [
      {
        titleKey: 'reports.lookerStudio',
        route: 'google-looker-studio',
        image: 'header-data-studio.svg',
        textKey: 'reportsLookerStudio',
      },
      {
        titleKey: 'reports.googleSheets',
        route: 'google-sheets',
        image: 'header-google-sheets.svg',
        textKey: 'reportsGoogleSheets',
      },
      {
        titleKey: 'reports.excel',
        route: 'excel',
        image: 'header-excel.svg',
        textKey: 'reportsExcel',
      },
      {
        titleKey: 'reports.dataExplorer',
        route: 'explorer',
        iconImage: '',
        image: 'header-data-explorer.svg',
        textKey: 'dataExplorer',
      },
    ],
  },

  {
    groupTitleKey: 'exports',
    // groupIcon: 'exit_to_app',
    groupIconImage: 'icon_exports.svg',
    groupRoute: 'integrations',
    groupRouteNav: 'exports',
    groupRouteIsOrganization: true,
    groupItems: [
      {
        titleKey: 'exports.googleAnalytics',
        route: 'google-analytics',
        image: 'header-google-analytics.svg',
        textKey: 'googleAnalytics',
      },
      {
        titleKey: 'exports.sql',
        route: 'sql',
        image: 'header-sql-warehouse.svg',
        textKey: 'sql',
        isEnterprise: true,
      },
      {
        titleKey: 'exports.bigQuery',
        route: 'exports',
        image: 'header-big-query.svg',
        textKey: 'bigQuery',
        isEnterprise: true,
      },
      {
        titleKey: 'exports.ftp',
        route: 'exports',
        image: 'header-ftp.svg',
        textKey: 'ftp',
        isEnterprise: true,
      },
      {
        titleKey: 'exports.mysql',
        route: 'exports',
        image: 'header-mysql.svg',
        textKey: 'mysql',
        isEnterprise: true,
      },
      {
        titleKey: 'exports.api',
        route: 'api',
        image: 'header-api.svg',
        textKey: 'api',
        isEnterprise: true,
      },
    ],
  },
  {
    groupTitleKey: 'tools',
    // groupIcon: 'construction',
    groupIconImage: 'icon_tools.svg',
    groupRoute: 'resources',
    groupRouteNav: 'tools',
    groupRouteIsOrganization: false,
    groupItems: [
      {
        titleKey: 'tools.templates',
        route: 'templates',
        image: 'header-templates.svg',
        textKey: 'templates',
      },
      {
        titleKey: 'tools.schemaExplorer',
        route: 'schema',
        image: 'header-schema-explorer.svg',
        textKey: 'schema',
      },
      {
        titleKey: 'tools.plans',
        route: 'plans',
        image: '',
        textKey: '',
      },
      {
        titleKey: 'tools.downtimeMonitor',
        route: 'status',
        image: 'header-downtime.svg',
        textKey: 'downtime',
        isAdmin: true,
      },
      {
        titleKey: 'tools.emails',
        route: 'emails',
        image: '',
        textKey: '',
        isAdmin: true,
      },
    ],
  },
];
