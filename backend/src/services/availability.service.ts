import prisma from "../config/database";

type CreateAvailabilityInput = {
  dayOfWeek: string;
  startTime: string;
  endTime: string;
};

export async function getMyAvailabilityService(userId: string) {
  return prisma.availability.findMany({
    where: { userId },
    orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
  });
}

export async function getUserAvailabilityService(
  targetUserId: string,
  requesterId: string
) {
  if (targetUserId !== requesterId) {
    const connection = await prisma.connection.findFirst({
      where: {
        status: "ACCEPTED",
        OR: [
          { senderId: requesterId, receiverId: targetUserId },
          { senderId: targetUserId, receiverId: requesterId },
        ],
      },
    });

    if (!connection) {
      throw new Error("You can only view availability for accepted connections");
    }
  }

  return prisma.availability.findMany({
    where: { userId: targetUserId },
    orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
  });
}

export async function createAvailabilityService(
  userId: string,
  data: CreateAvailabilityInput
) {
  const existingSlots = await prisma.availability.findMany({
    where: {
      userId,
      dayOfWeek: data.dayOfWeek,
    },
  });

  const overlaps = existingSlots.some(
    (slot) => slot.startTime < data.endTime && slot.endTime > data.startTime
  );

  if (overlaps) {
    throw new Error("This time slot overlaps with an existing availability slot");
  }

  return prisma.availability.create({
    data: {
      userId,
      dayOfWeek: data.dayOfWeek,
      startTime: data.startTime,
      endTime: data.endTime,
    },
  });
}

export async function deleteAvailabilityService(
  availabilityId: string,
  userId: string
) {
  const slot = await prisma.availability.findUnique({
    where: { availabilityId },
  });

  if (!slot || slot.userId !== userId) {
    throw new Error("Availability slot not found or not authorized");
  }

  return prisma.availability.delete({
    where: { availabilityId },
  });
}
