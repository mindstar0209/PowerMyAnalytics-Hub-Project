export enum UserPermission {
  Owner = 'owner',
  Editor = 'editor',
  Viewer = 'viewer'
}

export interface PublicUserData {
  displayName: string;
  email: string;
  photoURL: string;
}
