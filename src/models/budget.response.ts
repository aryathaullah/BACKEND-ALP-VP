export interface BudgetTodayResponse {
  userName: string;
  balance: number;
  committed: number;
  emergencyReserve: number;
  freeMoney: number;
  daysLeft: number;
  nextAllowanceDate: Date;
  safeToSpendToday: number;
  spentToday: number;
  remainingToday: number;
  predictedSpending: number;
  projectedEndBalance: number;
  status: string;
  method: string;
  trainingDays: number;
}

export interface SimulationResponse {
  price: number;
  verdict: string;
  remainingTodayBefore: number;
  remainingTodayAfter: number;
  tomorrowBudget: number;
  projectedEndBalance: number;
  nextAllowanceDate: Date;
}
