-- CreateEnum
CREATE TYPE "ParticipantStatus" AS ENUM ('INVITED', 'ACCEPTED', 'REJECTED');

-- AlterTable
ALTER TABLE "SessionParticipant" ADD COLUMN     "status" "ParticipantStatus" NOT NULL DEFAULT 'INVITED';
