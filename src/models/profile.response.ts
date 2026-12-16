export interface ProfileResponse {
  id: string;
  email: string;
  name: string;
  currency: string;
  allowanceDay: number;
  emergencyReserve: number;
  notificationsEnabled: boolean;
}
