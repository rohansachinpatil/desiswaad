import { prisma } from "../src/lib/prisma";

async function main() {
  try {
    console.log("Checking PostgreSQL database connection...");
    await prisma.$connect();
    console.log("SUCCESS: Prisma connected to PostgreSQL database!");
    const count = await prisma.restaurant.count();
    console.log(`Current restaurant records in database: ${count}`);
  } catch (error: any) {
    console.error("CONNECTION_ERROR:", error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
