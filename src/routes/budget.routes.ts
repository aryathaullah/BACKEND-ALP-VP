import { Router } from 'express';
import * as controller from '../controllers/budget.controller';

const router = Router();
router.get('/today', controller.today);
router.post('/simulate', controller.simulate);

export default router;
