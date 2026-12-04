import type { Role, UserStatus } from '../auth/roles';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phoneNumber: string;
  /** Nulo quando o papel gravado não é reconhecido. */
  role: Role | null;
  status: UserStatus;
  vehiclePlate: string | null;
  createdAt: string | null;
}
