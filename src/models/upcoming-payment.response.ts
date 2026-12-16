export interface UpcomingPaymentResponse {
  id: string;
  name: string;
  amount: number;
  dueDate: Date;
  status: string;
  icon: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UpcomingPaymentListResponse {
  items: UpcomingPaymentResponse[];
  total: number;
  totalAmount: number;
}
