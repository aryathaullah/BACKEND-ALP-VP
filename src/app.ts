import cors from 'cors';
import express, { Request, Response } from 'express';
import swaggerUi from 'swagger-ui-express';
import { errorHandler } from './middleware/error-handler';
import { authenticate } from './middleware/auth';
import authRoutes from './routes/auth.routes';
import budgetRoutes from './routes/budget.routes';
import transactionRoutes from './routes/transaction.routes';
import upcomingPaymentRoutes from './routes/upcoming-payment.routes';
import profileRoutes from './routes/profile.routes';
import { ErrorResponse } from './models/error.response';
import { openAPIDocument } from './validations/open-api';

const app = express();

app.use(cors({
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
}));
app.use(express.json());
app.get('/health', function health(_req: Request, res: Response) {
  res.json({ status: 'ok' });
});
app.get('/openapi.json', function openAPIJson(_req: Request, res: Response) {
  res.json(openAPIDocument);
});
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openAPIDocument));
app.use('/auth', authRoutes);
app.use('/budget', authenticate, budgetRoutes);
app.use('/transactions', authenticate, transactionRoutes);
app.use('/upcoming-payments', authenticate, upcomingPaymentRoutes);
app.use('/profile', authenticate, profileRoutes);
app.use(function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: 'Route not found' } satisfies ErrorResponse);
});

app.use(errorHandler);

export default app;
