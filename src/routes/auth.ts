import { Router } from 'express';
import { redirectToGoogle, googleCallback, getMe, logout } from '../controllers/authController';
import { authenticate } from '../middleware/authenticate';

const router = Router();

router.get('/google', redirectToGoogle);
router.get('/google/callback', googleCallback);
router.get('/me', authenticate, getMe);
router.post('/logout', authenticate, logout);

export default router;
