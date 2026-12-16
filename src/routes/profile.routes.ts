import { Router } from 'express';
import * as controller from '../controllers/profile.controller';

const router = Router();
router.get('/', controller.get);
router.put('/', controller.update);

export default router;
