# SkillSwap: The Alliance of Olympus

> **Connect Skills. Exchange Knowledge. Grow Together.**

SkillSwap is a student-oriented peer-to-peer skill exchange platform
where students can connect, teach, learn, and collaborate with each
other.

The platform aims to create a collaborative learning ecosystem where
students can discover people with complementary skills, exchange
knowledge, build meaningful connections, and track their learning
journeys.

## Table of Contents

-   [Overview](#1-overview)
-   [Problem Statement](#2-problem-statement)
-   [Key Features](#3-key-features)
-   [Technology Stack](#4-technology-stack)
-   [Project Architecture](#5-project-architecture)
-   [Backend Modules](#6-backend-modules)
-   [API Overview](#7-api-overview)
-   [Real-Time Messaging](#8-real-time-messaging-events)
-   [Database Design](#9-database-design)
-   [Installation and Setup](#10-installation-and-setup)
-   [Environment Variables](#environment-variables)
-   [Running the Project](#running-the-project)
-   [Project Roadmap](#11-project-roadmap)
-   [Future Scope](#12-future-scope)
-   [Contributors](#13-contributors)

## 1. Overview

Students often possess valuable skills but lack an effective platform to
exchange knowledge with their peers.

For example: - A student proficient in Python may want to learn React. -
Another student skilled in React may want to learn Python.

SkillSwap bridges this gap by enabling students to connect based on
their teaching and learning interests.

Unlike conventional learning platforms, SkillSwap emphasizes
peer-to-peer knowledge exchange, collaboration, and community-driven
learning.

## 2. Problem Statement

Students frequently face difficulties in:

-   Finding peers who can teach specific skills.
-   Discovering students with complementary learning interests.
-   Building meaningful academic connections.
-   Coordinating collaborative learning sessions.
-   Tracking their learning progress.
-   Establishing credibility for the skills they claim to possess.

SkillSwap aims to address these challenges through a unified platform
for student collaboration and skill exchange.

## 3. Key Features

### User Authentication

-   Student registration and login.
-   Secure password hashing using bcrypt.
-   JWT-based authentication.
-   Protected routes and session validation.
-   Logout with token invalidation.

### Profile Management

-   Create and update student profiles.
-   Add college and department information.
-   Write personal biographies.
-   Add profile picture URLs.
-   View other students' public profiles.

### Skill Management

-   Add skills to personal profiles.
-   Specify whether a skill is offered for teaching or desired for
    learning.
-   Define proficiency levels: Beginner, Intermediate, and Advanced.
-   Prevent duplicate skill assignments.
-   Search and discover available skills.

### Student Discovery

-   Discover registered students.
-   Search by name.
-   Filter by college and department.
-   Filter by skills, skill type, and proficiency.
-   Pagination support.

### Connection Management

-   Send connection requests.
-   Accept or reject incoming requests.
-   View incoming and outgoing requests.
-   Discover connected students.
-   Remove existing connections.
-   Prevent duplicate and invalid connection requests.

### Real-Time Messaging

-   Real-time communication using Socket.IO.
-   JWT-authenticated socket connections.
-   Private user-specific socket rooms.
-   Persistent message storage in PostgreSQL.
-   Conversation history retrieval.
-   Read receipts and unread message counts.
-   Restrict messaging to accepted connections.

### Learning and Skill Verification

Planned capabilities include: - Practical skill assessments. -
Project-based verification. - Peer endorsements. - Learning progress
tracking.

## 4. Technology Stack

  Technology     Purpose
  -------------- -------------------------
  Node.js        JavaScript runtime
  Express.js     Backend framework
  TypeScript     Type-safe development
  PostgreSQL     Relational database
  Prisma ORM     Database operations
  JWT            Authentication
  bcrypt         Password hashing
  Socket.IO      Real-time communication
  Zod            Request validation
  Postman        API testing
  Git & GitHub   Version control

## 5. Project Architecture

The backend follows a modular MVC-inspired architecture with separate
responsibilities for routes, controllers, services, middleware, and
validators.

``` text
SkillSwap/
│
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   │
│   ├── src/
│   │   ├── config/
│   │   │   └── database.ts
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── validators/
│   │   ├── socket/
│   │   │   ├── socket.middleware.ts
│   │   │   └── message.handler.ts
│   │   └── server.ts
│   │
│   ├── .env
│   ├── .gitignore
│   ├── package.json
│   └── tsconfig.json
│
└── README.md
```

## 6. Backend Modules

  Module             Main Responsibilities
  ------------------ -------------------------------------
  Authentication     Registration, login, JWT and logout
  User Management    Profiles and student discovery
  Skill Management   Teaching and learning preferences
  Connections        Student connection requests
  Messaging          Real-time communication and history
  Read Tracking      Read receipts and unread counts

## 7. API Overview

Base URL:

``` text
http://localhost:5000/api
```

### Authentication

  Method   Endpoint           Description
  -------- ------------------ ------------------------
  POST     `/auth/register`   Register student
  POST     `/auth/login`      Login student
  GET      `/auth/me`         Get authenticated user
  POST     `/auth/logout`     Logout

### Skills

  Method   Endpoint                 Description
  -------- ------------------------ ---------------------
  POST     `/skills`                Add a skill
  GET      `/skills/my-skills`      Get personal skills
  GET      `/skills/discover`       Discover skills
  DELETE   `/skills/:userSkillId`   Remove a skill

### Users and Profiles

  Method   Endpoint                   Description
  -------- -------------------------- ---------------------
  GET      `/users`                   Discover students
  PATCH    `/users/profile`           Update own profile
  GET      `/users/profile/:userId`   View public profile

### Connections

  Method   Endpoint                              Description
  -------- ------------------------------------- -------------------------
  POST     `/connections/:receiverId`            Send connection request
  GET      `/connections/incoming`               Incoming requests
  GET      `/connections/outgoing`               Outgoing requests
  PATCH    `/connections/:connectionId/accept`   Accept request
  PATCH    `/connections/:connectionId/reject`   Reject request
  GET      `/connections/connected`              Get connected students
  DELETE   `/connections/:connectionId`          Remove connection

### Messaging

  Method   Endpoint                   Description
  -------- -------------------------- ---------------------------
  GET      `/messages/:userId`        Fetch conversation
  PATCH    `/messages/:userId/read`   Mark messages as read
  GET      `/messages/unread`         Get unread message counts

Protected endpoints require a JWT Bearer Token:

``` http
Authorization: Bearer YOUR_JWT_TOKEN
```

## 8. Real-Time Messaging Events

SkillSwap uses Socket.IO for real-time communication.

### Client-to-Server Events

  Event            Purpose
  ---------------- --------------------------------
  `send_message`   Send a new message
  `mark_as_read`   Mark received messages as read

### Server-to-Client Events

  Event            Purpose
  ---------------- -----------------------
  `new_message`    Receive a new message
  `message_read`   Receive read receipt

Messages are persisted in PostgreSQL before being emitted to connected
users.

## 9. Database Design

The current database includes the following core models:

-   **User:** Student account and profile information.
-   **Skill:** Available skills and their categories.
-   **UserSkill:** Relationship between students and skills.
-   **Connection:** Student connection requests and relationships.
-   **Message:** Persistent one-to-one messages.

Prisma manages database relationships, migrations, indexes, and
constraints.

Additional models for learning sessions, reviews, verification,
recommendations, and community groups are planned.

## 10. Installation and Setup

### Prerequisites

Install the following:

-   Node.js
-   npm
-   PostgreSQL
-   Git

### Clone the Repository

``` bash
git clone YOUR_REPOSITORY_URL
cd SkillSwap/backend
```

### Install Dependencies

``` bash
npm install
```

### Environment Variables

Create a `.env` file in the backend root directory:

``` env
PORT=5000

DATABASE_URL="postgresql://USERNAME:PASSWORD@localhost:5432/skillswap?schema=public"

JWT_SECRET=your_secure_secret
JWT_EXPIRES_IN=7d
```

Replace the database username and password with your PostgreSQL
credentials. URL-encode special characters in the database password when
required.

**Never commit your `.env` file to GitHub.**

### Set Up the Database

Generate Prisma Client:

``` bash
npx prisma generate
```

Run database migrations:

``` bash
npx prisma migrate dev
```

### Running the Project

Start the development server:

``` bash
npm run dev
```

The backend server runs at:

``` text
http://localhost:5000
```

Build the project:

``` bash
npm run build
```

## 11. Project Roadmap

### Implemented Backend Foundations

-   Authentication and authorization.
-   Profile management.
-   Skill management.
-   Student discovery.
-   Connection management.
-   Socket.IO integration.
-   Real-time message handling.
-   Conversation history.
-   Read receipts.
-   Unread message tracking.

### Upcoming Development

-   Frontend integration using React and TypeScript.
-   Learning session scheduling.
-   Student availability management.
-   Reviews and ratings.
-   Learning progress tracking.
-   Skill verification and practical assessments.
-   AI-powered student matching.
-   Personalized learning roadmaps.
-   Community groups.
-   Notifications.

## 12. Future Scope

SkillSwap aims to evolve into an intelligent peer-learning ecosystem.

Potential enhancements include:

-   AI-based matching of students based on complementary skills.
-   Personalized learning recommendations.
-   Skill credibility and verification mechanisms.
-   Smart learning roadmaps.
-   Community-driven collaborative learning.
-   Reputation and contribution scoring.

## 13. Contributors

Developed as a collaborative academic project by a team of four
students.

**Project:** SkillSwap: The Alliance of Olympus

**Tagline:** Connect Skills. Exchange Knowledge. Grow Together.

------------------------------------------------------------------------

*Built with the vision of making students both learners and teachers in
a collaborative learning community.*
