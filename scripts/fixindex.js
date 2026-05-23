require('dotenv').config();
const mongoose = require('mongoose');

async function fixIndex() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB...');

    const db = mongoose.connection.db;
    const collection = db.collection('budgets');

    // List all indexes
    const indexes = await collection.indexes();
    console.log('Current indexes:', indexes.map(i => i.name));

    // Drop the wrong index (without user field)
    try {
      await collection.dropIndex('category_1_month_1_year_1');
      console.log('✅ Dropped old wrong index!');
    } catch (e) {
      console.log('ℹ️  Index not found or already removed:', e.message);
    }

    console.log('✅ Done! Now restart your server with: npm run dev');
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

fixIndex();
