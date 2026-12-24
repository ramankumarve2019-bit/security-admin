ALTER TABLE "Employee" ADD COLUMN "clientId" TEXT;
CREATE INDEX "Employee_clientId_idx" ON "Employee"("clientId");
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE SET NULL ON UPDATE CASCADE;
