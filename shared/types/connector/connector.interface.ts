
export interface Connector {
  type: string;
  title: string;
  color: { base: string, contrast: string };
  logoName: string;
  integrations: {
    dataStudio: string;
    googleAnalytics: boolean;
    googleSheets: boolean;
  };
}

