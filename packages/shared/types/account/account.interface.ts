export interface ProviderAccount {
  id: string;
  type: string;
  name: string;
  email: string | null;
  photoURL: string | null;
  timezone?: string;
}
