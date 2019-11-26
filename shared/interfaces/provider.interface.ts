export type ProviderType = string;

export interface Provider {
  type: ProviderType;
  title: string;
  color: { base: string, contrast: string };
  connectors: string[];
}

