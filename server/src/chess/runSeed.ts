import { connectDB } from '../config/db';
import { seedCatalog } from './seedData';

async function main() {
  await connectDB();
  await seedCatalog();
  process.exit(0);
}

main().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
