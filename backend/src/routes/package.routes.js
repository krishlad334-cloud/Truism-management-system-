import { Router } from 'express';
import * as packageController from '../controllers/package.controller.js';

const router = Router();

router.get('/', packageController.listPublic);
router.get('/:id', packageController.getPublicById);

export default router;
