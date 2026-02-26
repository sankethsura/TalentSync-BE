import { Request, Response } from 'express';
import { getProfile, upsertProfile, updateResumeUrl } from '../services/profileService';

export async function fetchProfile(req: Request, res: Response): Promise<void> {
  try {
    const profile = await getProfile(req.user!.id);

    if (!profile) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    res.json({ profile });
  } catch (err) {
    console.error('Fetch profile error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function saveProfile(req: Request, res: Response): Promise<void> {
  try {
    const profile = await upsertProfile(req.user!.id, req.body);
    res.json({ profile });
  } catch (err) {
    console.error('Save profile error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function uploadResumeDone(req: Request, res: Response): Promise<void> {
  try {
    const file = req.file as Express.MulterS3.File | undefined;

    if (!file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }

    const resumeUrl = file.location;
    const resumeFileName = file.originalname;

    await updateResumeUrl(req.user!.id, resumeUrl, resumeFileName);

    res.json({ resumeUrl, resumeFileName });
  } catch (err) {
    console.error('Resume upload error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}
