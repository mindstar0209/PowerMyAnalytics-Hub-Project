export enum UserRole {
  Owner = 'owner',
  Editor = 'editor',
  Viewer = 'viewer',
}

export interface PublicUserData {
  uid?: string;
  displayName: string;
  email: string | null;
  photoURL: string | null;
  isTokenValid?: boolean;
  timezone: string | null;
}
