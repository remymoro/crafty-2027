-- CreateTable
CREATE TABLE "Password" (
    "userName" TEXT NOT NULL,
    "hash" TEXT NOT NULL,

    CONSTRAINT "Password_pkey" PRIMARY KEY ("userName")
);

-- AddForeignKey
ALTER TABLE "Password" ADD CONSTRAINT "Password_userName_fkey" FOREIGN KEY ("userName") REFERENCES "User"("name") ON DELETE CASCADE ON UPDATE CASCADE;
