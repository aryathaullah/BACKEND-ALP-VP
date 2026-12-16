import { User } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../prisma';
import { profileInput } from '../validations/profile.validation';
import { ProfileResponse } from '../models/profile.response';

type ProfileInput = z.infer<typeof profileInput>;

function toResponse(user: User): ProfileResponse {
  return {
    name: user.name,
    email: user.email,
    currency: user.currency,
    allowanceDay: user.allowanceDay,
    emergencyReserve: user.emergencyReserve,
    notificationsEnabled: user.notificationsEnabled,
  };
}

export const profileService = {
  async get(userId: string) {
    return toResponse(await prisma.user.findUniqueOrThrow({ where: { id: userId } }));
  },
  async update(userId: string, input: ProfileInput) {
    return toResponse(await prisma.user.update({ where: { id: userId }, data: input }));
  },
};
