import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export async function recordActivity(input: {
  action: string;
  entity: string;
  entityId?: string;
  actorId?: string | null;
  details?: Prisma.InputJsonValue;
}) {
  return prisma.activityLog.create({
    data: {
      action: input.action,
      entity: input.entity,
      entityId: input.entityId,
      actorId: input.actorId ?? null,
      details: input.details,
    },
  });
}
