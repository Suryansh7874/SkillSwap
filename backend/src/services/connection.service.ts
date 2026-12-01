

import  prisma  from "../config/database";

export const sendConnectionRequestService = async (
  senderId: string,
  receiverId: string
) => {
  // 1. Prevent sending request to yourself
  if (senderId === receiverId) {
    throw new Error("You cannot send a request to yourself");
  }

  // 2. Check whether receiver exists
  const receiver = await prisma.user.findUnique({
    where: { userId: receiverId },
    select: {
      userId: true,
      accountStatus: true,
    },
  });

  if (!receiver || receiver.accountStatus !== "ACTIVE") {
    throw new Error("User not found or inactive");
  }

  // 3. Check existing request in the same direction
  const existingRequest = await prisma.connection.findUnique({
    where: {
      senderId_receiverId: {
        senderId,
        receiverId,
      },
    },
  });

  if (existingRequest) {
    if (existingRequest.status === "PENDING") {
      throw new Error("Connection request already pending");
    }

    if (existingRequest.status === "ACCEPTED") {
      throw new Error("You are already connected");
    }

    // Allow resending a previously rejected request
    return await prisma.connection.update({
      where: {
        connectionId: existingRequest.connectionId,
      },
      data: {
        status: "PENDING",
      },
    });
  }

  // 4. Check reverse-direction request
  const reverseRequest = await prisma.connection.findUnique({
    where: {
      senderId_receiverId: {
        senderId: receiverId,
        receiverId: senderId,
      },
    },
  });

  if (reverseRequest?.status === "ACCEPTED") {
    throw new Error("You are already connected");
  }

  if (reverseRequest?.status === "PENDING") {
    throw new Error(
      "This user has already sent you a request. Accept their request instead."
    );
  }

  // 5. Create a new request
  return await prisma.connection.create({
    data: {
      senderId,
      receiverId,
    },
  });
};

// Get requests received by the logged-in user
export const getIncomingRequestsService = async (userId: string) => {
  return await prisma.connection.findMany({
    where: {
      receiverId: userId,
      status: "PENDING",
    },
    include: {
      sender: {
        select: {
          userId: true,
          name: true,
          email: true,
          college: true,
          department: true,
          bio: true,
          profilePicture: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};


// Get requests sent by the logged-in user
export const getOutgoingRequestsService = async (userId: string) => {
  return await prisma.connection.findMany({
    where: {
      senderId: userId,
      status: "PENDING",
    },
    include: {
      receiver: {
        select: {
          userId: true,
          name: true,
          email: true,
          college: true,
          department: true,
          bio: true,
          profilePicture: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};

// Accept a connection request
export const acceptConnectionRequestService = async (
  userId: string,
  connectionId: string
) => {
  const request = await prisma.connection.findUnique({
    where: {
      connectionId,
    },
  });

  if (!request) {
    throw new Error("Connection request not found");
  }

  // Only receiver can accept
  if (request.receiverId !== userId) {
    throw new Error("You are not authorized to accept this request");
  }

  if (request.status !== "PENDING") {
    throw new Error("This request has already been processed");
  }

  return await prisma.connection.update({
    where: {
      connectionId,
    },
    data: {
      status: "ACCEPTED",
    },
  });
};


// Reject a connection request
export const rejectConnectionRequestService = async (
  userId: string,
  connectionId: string
) => {
  const request = await prisma.connection.findUnique({
    where: {
      connectionId,
    },
  });

  if (!request) {
    throw new Error("Connection request not found");
  }

  // Only receiver can reject
  if (request.receiverId !== userId) {
    throw new Error("You are not authorized to reject this request");
  }

  if (request.status !== "PENDING") {
    throw new Error("This request has already been processed");
  }

  return await prisma.connection.update({
    where: {
      connectionId,
    },
    data: {
      status: "REJECTED",
    },
  });
};

export const getConnectedUsersService = async (userId: string) => {
  const connections = await prisma.connection.findMany({
    where: {
      status: "ACCEPTED",
      OR: [
        { senderId: userId },
        { receiverId: userId },
      ],
    },
    include: {
      sender: {
        select: {
          userId: true,
          name: true,
          email: true,
          college: true,
          department: true,
          bio: true,
          profilePicture: true,
        },
      },
      receiver: {
        select: {
          userId: true,
          name: true,
          email: true,
          college: true,
          department: true,
          bio: true,
          profilePicture: true,
        },
      },
    },
    orderBy: {
      updatedAt: "desc",
    },
  });

  return connections.map((connection) => ({
    connectionId: connection.connectionId,
    connectedAt: connection.updatedAt,
    user:
      connection.senderId === userId
        ? connection.receiver
        : connection.sender,
  }));
};

export const removeConnectionService = async (
  userId: string,
  connectionId: string
) => {
  const connection = await prisma.connection.findUnique({
    where: {
      connectionId,
    },
  });

  if (!connection) {
    throw new Error("Connection not found");
  }

  // Only participants can remove the connection
  if (
    connection.senderId !== userId &&
    connection.receiverId !== userId
  ) {
    throw new Error("You are not authorized to remove this connection");
  }

  if (connection.status !== "ACCEPTED") {
    throw new Error("Only accepted connections can be removed");
  }

  await prisma.connection.delete({
    where: {
      connectionId,
    },
  });

  return { connectionId };
};