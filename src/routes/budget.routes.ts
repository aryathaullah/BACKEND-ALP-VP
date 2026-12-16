import { Router } from 'express';
import * as controller from '../controllers/budget.controller';

const router = Router();
router.get('/today', controller.today);

export default router;
