import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import {
  getGoogleAuthUrl,
  exchangeCodeForTokens,
  getGoogleUserInfo,
} from '../services/googleAuthService';
import { signJwt } from '../utils/jwt';

const prisma = new PrismaClient();

export async function redirectToGoogle(_req: Request, res: Response): Promise<void> {
  const url = getGoogleAuthUrl();
  res.redirect(url);
}

export async function googleCallback(req: Request, res: Response): Promise<void> {
  const { code, error } = req.query as { code?: string; error?: string };
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

  if (error || !code) {
    res.redirect(`${frontendUrl}/login?error=oauth_failed`);
    return;
  }

  try {
    const accessToken = await exchangeCodeForTokens(code);
    const googleUser = await getGoogleUserInfo(accessToken);

    // Upsert user in DB
    const user = await prisma.user.upsert({
      where: { googleId: googleUser.sub },
      create: {
        email: googleUser.email,
        name: googleUser.name,
        googleId: googleUser.sub,
        picture: googleUser.picture,
      },
      update: {
        email: googleUser.email,
        name: googleUser.name,
        picture: googleUser.picture,
      },
    });

    const token = signJwt({ sub: user.id, email: user.email });

    if (!user.profileComplete) {
      res.redirect(`${frontendUrl}/auth/callback?token=${token}`);
    } else {
      res.redirect(`${frontendUrl}/auth/callback?token=${token}&redirect=dashboard`);
    }
  } catch (err) {
    console.error('Google OAuth error:', err);
    res.redirect(`${frontendUrl}/login?error=server_error`);
  }
}

export async function getMe(req: Request, res: Response): Promise<void> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        email: true,
        name: true,
        picture: true,
        profileComplete: true,
        createdAt: true,
      },
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({ user });
  } catch (err) {
    console.error('Get me error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function logout(_req: Request, res: Response): Promise<void> {
  // Stateless JWT — client discards token
  res.json({ message: 'Logged out successfully' });
}
