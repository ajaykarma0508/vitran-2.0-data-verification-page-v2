-- AlterTable
ALTER TABLE "Customer" ADD COLUMN     "primaryCustomerGroupId" INTEGER;

-- CreateTable
CREATE TABLE "CustomerGroup" (
    "id" SERIAL NOT NULL,
    "name" TEXT,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomerGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomerGroupMember" (
    "customerGroupId" INTEGER NOT NULL,
    "customerId" INTEGER NOT NULL,
    "fromDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "thruDate" TIMESTAMP(3)
);

-- CreateTable
CREATE TABLE "WorkerGroupAssignment" (
    "workerId" INTEGER NOT NULL,
    "customerGroupId" INTEGER NOT NULL,
    "fromDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "thruDate" TIMESTAMP(3)
);

-- CreateIndex
CREATE UNIQUE INDEX "CustomerGroupMember_customerGroupId_customerId_fromDate_key" ON "CustomerGroupMember"("customerGroupId", "customerId", "fromDate");

-- CreateIndex
CREATE UNIQUE INDEX "WorkerGroupAssignment_customerGroupId_workerId_fromDate_key" ON "WorkerGroupAssignment"("customerGroupId", "workerId", "fromDate");

-- AddForeignKey
ALTER TABLE "CustomerGroupMember" ADD CONSTRAINT "CustomerGroupMember_customerGroupId_fkey" FOREIGN KEY ("customerGroupId") REFERENCES "CustomerGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerGroupMember" ADD CONSTRAINT "CustomerGroupMember_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("customerId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkerGroupAssignment" ADD CONSTRAINT "WorkerGroupAssignment_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "Worker"("workerId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkerGroupAssignment" ADD CONSTRAINT "WorkerGroupAssignment_customerGroupId_fkey" FOREIGN KEY ("customerGroupId") REFERENCES "CustomerGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
