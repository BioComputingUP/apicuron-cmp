export const UserRole = {
  Admin: 'admin',
  OrcidUser: 'orcid_user',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export interface JwtPayload {
  sub: string;
  role: UserRole;
  username?: string;
  name?: string;
}
