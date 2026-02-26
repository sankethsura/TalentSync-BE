import { PrismaClient, RemotePreference, ProficiencyLevel } from '@prisma/client';

const prisma = new PrismaClient();

export interface SkillInput {
  name: string;
  proficiencyLevel?: ProficiencyLevel;
  yearsOfExperience?: number;
}

export interface ProfileInput {
  phone?: string;
  location?: string;
  yearsOfExperience?: number;
  primaryJobTitle?: string;
  remotePreference?: RemotePreference;
  minExpectedSalary?: number;
  dailyApplicationLimit?: number;
  skills?: SkillInput[];
  preferredJobTitles?: string[];
  preferredLocations?: string[];
}

export async function getProfile(userId: string) {
  return prisma.candidateProfile.findUnique({
    where: { userId },
    include: {
      skills: true,
      preferredJobTitles: true,
      preferredLocations: true,
    },
  });
}

export async function upsertProfile(userId: string, data: ProfileInput) {
  const { skills = [], preferredJobTitles = [], preferredLocations = [], ...profileData } = data;

  // Upsert the profile
  const profile = await prisma.candidateProfile.upsert({
    where: { userId },
    create: {
      userId,
      ...profileData,
    },
    update: {
      ...profileData,
    },
  });

  // Delete and recreate skills
  await prisma.skill.deleteMany({ where: { profileId: profile.id } });
  if (skills.length > 0) {
    await prisma.skill.createMany({
      data: skills.map((s) => ({
        profileId: profile.id,
        name: s.name,
        proficiencyLevel: s.proficiencyLevel ?? ProficiencyLevel.INTERMEDIATE,
        yearsOfExperience: s.yearsOfExperience,
      })),
    });
  }

  // Delete and recreate preferred job titles
  await prisma.preferredJobTitle.deleteMany({ where: { profileId: profile.id } });
  if (preferredJobTitles.length > 0) {
    await prisma.preferredJobTitle.createMany({
      data: preferredJobTitles.map((title) => ({ profileId: profile.id, title })),
    });
  }

  // Delete and recreate preferred locations
  await prisma.preferredLocation.deleteMany({ where: { profileId: profile.id } });
  if (preferredLocations.length > 0) {
    await prisma.preferredLocation.createMany({
      data: preferredLocations.map((location) => ({ profileId: profile.id, location })),
    });
  }

  // Mark user profile as complete if key fields are present
  if (profileData.primaryJobTitle && profileData.yearsOfExperience !== undefined) {
    await prisma.user.update({
      where: { id: userId },
      data: { profileComplete: true },
    });
  }

  return getProfile(userId);
}

export async function updateResumeUrl(userId: string, resumeUrl: string, resumeFileName: string) {
  return prisma.candidateProfile.upsert({
    where: { userId },
    create: { userId, resumeUrl, resumeFileName },
    update: { resumeUrl, resumeFileName },
  });
}
