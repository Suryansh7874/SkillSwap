
import prisma from "../config/database";
import { createNotificationService } from "./notification.service";

type CreateSessionInput = {
  receiverId: string;
  title: string;
  description?: string;
  scheduledAt: string;
  durationMinutes: number;
  mode: "ONLINE" | "OFFLINE";
  meetingLink?: string;
  location?: string;
};

// Notification helper
async function notifySessionEvent(
  data: Parameters<typeof createNotificationService>[0]
) {
  try {
    await createNotificationService(data);
  } catch (error) {
    console.error("Session notification failed:", error);
  }
}

function getSessionEnd(start: Date, duration: number) {
  return new Date(start.getTime() + duration * 60_000);
}

function getDayName(date: Date) {
  return [
    "SUNDAY",
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
  ][date.getUTCDay()];
}

function getTime(date: Date) {
  return `${String(date.getUTCHours()).padStart(2, "0")}:${String(
    date.getUTCMinutes()
  ).padStart(2, "0")}`;
}

async function checkAvailability(
  userId: string,
  start: Date,
  end: Date
) {
  // This first version supports slots within one calendar day.
  if (start.toISOString().slice(0, 10) !== end.toISOString().slice(0, 10)) {
    throw new Error("Sessions cannot cross midnight");
  }

  const slots = await prisma.availability.findMany({
    where: {
      userId,
      dayOfWeek: getDayName(start),
    },
  });

  const startTime = getTime(start);
  const endTime = getTime(end);

  const available = slots.some(
    (slot) => slot.startTime <= startTime && slot.endTime >= endTime
  );

  if (!available) {
    throw new Error("The selected time is outside the student's availability");
  }
}

async function checkConflict(
  userId: string,
  start: Date,
  end: Date,
  excludeSessionId?: string
) {
  const sessions = await prisma.learningSession.findMany({
    where: {
      status: "SCHEDULED",
      sessionId: excludeSessionId
        ? { not: excludeSessionId }
        : undefined,
      scheduledAt: { lt: end },
      organizerId: userId,
      participants: {
        some: {
          userId,
          OR: [
            { status: "ACCEPTED" },
            { status: "INVITED" },
          ],
        },
      },
    },
    select: {
      scheduledAt: true,
      durationMinutes: true,
    },
  });

  const overlaps = sessions.some((session) => {
    const existingEnd = getSessionEnd(
      session.scheduledAt,
      session.durationMinutes
    );

    return session.scheduledAt < end && existingEnd > start;
  });

  // Also check sessions where this student is an invitee.
  const invitedSessions = await prisma.learningSession.findMany({
    where: {
      status: "SCHEDULED",
      sessionId: excludeSessionId
        ? { not: excludeSessionId }
        : undefined,
      scheduledAt: { lt: end },
      participants: {
        some: {
          userId,
          status: { in: ["ACCEPTED", "INVITED"] },
        },
      },
    },
    select: {
      scheduledAt: true,
      durationMinutes: true,
    },
  });

  const participantOverlap = invitedSessions.some((session) => {
    const existingEnd = getSessionEnd(
      session.scheduledAt,
      session.durationMinutes
    );

    return session.scheduledAt < end && existingEnd > start;
  });

  if (overlaps || participantOverlap) {
    throw new Error("A participant already has a session at this time");
  }
}

// Create a learning session
function isSameUtcDay(date1: Date, date2: Date) {
  return (
    date1.getUTCFullYear() === date2.getUTCFullYear() &&
    date1.getUTCMonth() === date2.getUTCMonth() &&
    date1.getUTCDate() === date2.getUTCDate()
  );
}
export async function createSessionService(
  organizerId: string,
  data: CreateSessionInput
) {
  if (organizerId === data.receiverId) {
    throw new Error("You cannot invite yourself");
  }

  const start = new Date(data.scheduledAt);
  const now = new Date();

  if (start <= now) {
    throw new Error("Session must be scheduled in the future");
  }

  const end = getSessionEnd(start, data.durationMinutes);

  const connection = await prisma.connection.findFirst({
    where: {
      status: "ACCEPTED",
      OR: [
        { senderId: organizerId, receiverId: data.receiverId },
        { senderId: data.receiverId, receiverId: organizerId },
      ],
    },
  });

  if (!connection) {
    throw new Error("You can only invite an accepted connection");
  }
// Skip weekly availability for same-day instant sessions.
// Future sessions must follow the student's availability.
const isInstantSession = isSameUtcDay(start, now);

if (!isInstantSession) {
  await checkAvailability(organizerId, start, end);
}

// Always prevent overlapping sessions.
await checkConflict(organizerId, start, end);
await checkConflict(data.receiverId, start, end);

  const session = await prisma.learningSession.create({
    data: {
      organizerId,
      title: data.title,
      description: data.description,
      scheduledAt: start,
      durationMinutes: data.durationMinutes,
      mode: data.mode,
      meetingLink: data.meetingLink,
      location: data.location,
      participants: {
        create: [
          {
            userId: organizerId,
            role: "HOST",
            status: "ACCEPTED",
          },
          {
            userId: data.receiverId,
            role: "LEARNER",
            status: "INVITED",
          },
        ],
      },
    },
    include: {
      participants: {
        include: {
          user: {
            select: {
              userId: true,
              name: true,
              email: true,
            },
          },
        },
      },
    },
  });

  // Notify invited student
  await notifySessionEvent({
    userId: data.receiverId,
    actorId: organizerId,
    type: "SESSION_INVITATION",
    title: "New learning session invitation",
    message: `You have been invited to: ${data.title}`,
    resourceType: "SESSION",
    resourceId: session.sessionId,
  });

  return session;
}

// Get all sessions of the logged-in user
export async function getMySessionsService(userId: string) {
  return prisma.learningSession.findMany({
    where: {
      participants: { some: { userId } },
    },
    include: {
      organizer: {
        select: { userId: true, name: true },
      },
      participants: {
        include: {
          user: {
            select: { userId: true, name: true },
          },
        },
      },
    },
    orderBy: { scheduledAt: "asc" },
  });
}

// Get a particular session
export async function getSessionService(
  sessionId: string,
  userId: string
) {
  const session = await prisma.learningSession.findUnique({
    where: { sessionId },
    include: {
      organizer: {
        select: { userId: true, name: true },
      },
      participants: {
        include: {
          user: {
            select: { userId: true, name: true },
          },
        },
      },
    },
  });

  if (!session || !session.participants.some((p) => p.userId === userId)) {
    throw new Error("Session not found or access denied");
  }

  return session;
}

// Accept or reject a session invitation
export async function respondToInvitationService(
  sessionId: string,
  userId: string,
  response: "ACCEPTED" | "REJECTED"
) {
  const participant = await prisma.sessionParticipant.findUnique({
    where: {
      sessionId_userId: { sessionId, userId },
    },
    include: { session: true },
  });

  if (!participant || participant.role === "HOST") {
    throw new Error("Invitation not found");
  }

  if (participant.status !== "INVITED") {
    throw new Error("Invitation has already been answered");
  }

  if (participant.session.status !== "SCHEDULED") {
    throw new Error("This session is no longer active");
  }

  if (response === "ACCEPTED") {
    const start = participant.session.scheduledAt;
    const end = getSessionEnd(start, participant.session.durationMinutes);
const isInstantSession = isSameUtcDay(start, new Date());

if (!isInstantSession) {
  await checkAvailability(userId, start, end);
}

await checkConflict(userId, start, end, sessionId);
  }

  const updatedParticipant = await prisma.sessionParticipant.update({
    where: {
      sessionId_userId: { sessionId, userId },
    },
    data: { status: response },
  });

  // Notify organizer about invitation response
  await notifySessionEvent({
    userId: participant.session.organizerId,
    actorId: userId,
    type:
      response === "ACCEPTED"
        ? "SESSION_ACCEPTED"
        : "SESSION_REJECTED",
    title:
      response === "ACCEPTED"
        ? "Session invitation accepted"
        : "Session invitation rejected",
    message:
      response === "ACCEPTED"
        ? "A student accepted your session invitation."
        : "A student rejected your session invitation.",
    resourceType: "SESSION",
    resourceId: sessionId,
  });

  return updatedParticipant;
}

// Reschedule a learning session
export async function rescheduleSessionService(
  sessionId: string,
  organizerId: string,
  scheduledAt: string,
  durationMinutes?: number
) {
  const session = await prisma.learningSession.findUnique({
    where: { sessionId },
    include: { participants: true },
  });

  if (!session || session.organizerId !== organizerId) {
    throw new Error("Session not found or not authorized");
  }

  if (session.status !== "SCHEDULED") {
    throw new Error("Only scheduled sessions can be rescheduled");
  }

  const start = new Date(scheduledAt);
  const duration = durationMinutes ?? session.durationMinutes;

  if (start <= new Date()) {
    throw new Error("New session time must be in the future");
  }

  const end = getSessionEnd(start, duration);

  const acceptedParticipants = session.participants.filter(
    (p) => p.status === "ACCEPTED"
  );

  for (const participant of acceptedParticipants) {
    await checkAvailability(participant.userId, start, end);
    await checkConflict(participant.userId, start, end, sessionId);
  }

  const updatedSession = await prisma.learningSession.update({
    where: { sessionId },
    data: { scheduledAt: start, durationMinutes: duration },
  });

  // Notify accepted participants
  await Promise.all(
    acceptedParticipants.map((participant) =>
      notifySessionEvent({
        userId: participant.userId,
        actorId: organizerId,
        type: "SESSION_RESCHEDULED",
        title: "Session rescheduled",
        message: `The session "${session.title}" has been rescheduled.`,
        resourceType: "SESSION",
        resourceId: sessionId,
      })
    )
  );

  return updatedSession;
}

// Cancel a learning session
export async function cancelSessionService(
  sessionId: string,
  organizerId: string
) {
  const session = await prisma.learningSession.findUnique({
    where: { sessionId },
    include: { participants: true },
  });

  if (!session || session.organizerId !== organizerId) {
    throw new Error("Session not found or not authorized");
  }

  if (session.status !== "SCHEDULED") {
    throw new Error("Only scheduled sessions can be cancelled");
  }

  const cancelledSession = await prisma.learningSession.update({
    where: { sessionId },
    data: { status: "CANCELLED" },
  });

  // Notify accepted participants
  await Promise.all(
    session.participants
      .filter((p) => p.status === "ACCEPTED")
      .map((participant) =>
        notifySessionEvent({
          userId: participant.userId,
          actorId: organizerId,
          type: "SESSION_CANCELLED",
          title: "Session cancelled",
          message: `The session "${session.title}" has been cancelled.`,
          resourceType: "SESSION",
          resourceId: sessionId,
        })
      )
  );

  return cancelledSession;
}

// Complete a learning session
export async function completeSessionService(
  sessionId: string,
  organizerId: string
) {
  const session = await prisma.learningSession.findUnique({
    where: { sessionId },
    include: { participants: true },
  });

  if (!session || session.organizerId !== organizerId) {
    throw new Error("Session not found or not authorized");
  }

  if (session.status !== "SCHEDULED") {
    throw new Error("Only scheduled sessions can be completed");
  }

  const end = getSessionEnd(session.scheduledAt, session.durationMinutes);

  if (end > new Date()) {
    throw new Error("The session has not ended yet");
  }

  const completedSession = await prisma.learningSession.update({
    where: { sessionId },
    data: { status: "COMPLETED" },
  });

  // Notify accepted participants
  await Promise.all(
    session.participants
      .filter((p) => p.status === "ACCEPTED")
      .map((participant) =>
        notifySessionEvent({
          userId: participant.userId,
          actorId: organizerId,
          type: "SESSION_COMPLETED",
          title: "Session completed",
          message: `The session "${session.title}" has been marked completed.`,
          resourceType: "SESSION",
          resourceId: sessionId,
        })
      )
  );

  return completedSession;
}

// Mark attendance
export async function markAttendanceService(
  sessionId: string,
  organizerId: string,
  userId: string,
  status: "PRESENT" | "ABSENT"
) {
  const session = await prisma.learningSession.findUnique({
    where: { sessionId },
  });

  if (!session || session.organizerId !== organizerId) {
    throw new Error("Session not found or not authorized");
  }

  if (session.status !== "COMPLETED") {
    throw new Error("Complete the session before marking attendance");
  }

  const participant = await prisma.sessionParticipant.findUnique({
    where: { sessionId_userId: { sessionId, userId } },
  });

  if (!participant || participant.status !== "ACCEPTED") {
    throw new Error("Accepted participant not found");
  }

  return prisma.sessionParticipant.update({
    where: { sessionId_userId: { sessionId, userId } },
    data: { attendanceStatus: status },
  });
}
