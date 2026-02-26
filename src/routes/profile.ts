import { Router } from 'express';
import { fetchProfile, saveProfile, uploadResumeDone } from '../controllers/profileController';
import { authenticate } from '../middleware/authenticate';
import { uploadResume } from '../services/s3Service';

const router = Router();

router.get('/', authenticate, fetchProfile);
router.put('/', authenticate, saveProfile);
router.post('/resume', authenticate, uploadResume.single('resume'), uploadResumeDone);

export default router;
