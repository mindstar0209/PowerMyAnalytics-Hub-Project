export interface Provider {
  type: string;
  title: string;
  color: { base: string, contrast: string };
  connectors: string[];
}

