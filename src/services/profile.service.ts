import { User } from '@prisma/client';
import { prisma } from '../prisma';
import { ProfileResponse } from '../models/profile.response';
import { ProfileUpdate } from '../validations/profile.validation';

function toResponse(user: User): ProfileResponse {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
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

  async update(userId: string, input: ProfileUpdate) {
    return toResponse(await prisma.user.update({ where: { id: userId }, data: input }));
  },
};
