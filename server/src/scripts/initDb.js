import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/interview';

async function main() {
  console.log(`Connecting to MongoDB at: ${uri}`);
  await mongoose.connect(uri);
  console.log(`✅ Connected successfully to database: "${mongoose.connection.name}"`);

  // Ensure collections exist
  const collections = await mongoose.connection.db.listCollections().toArray();
  console.log(`Existing collections in "${mongoose.connection.name}":`, collections.map(c => c.name));

  // Test insert and read
  const testCollection = mongoose.connection.db.collection('system_check');
  const testDoc = { check: 'mongodb_connection_verified', timestamp: new Date() };
  const insertResult = await testCollection.insertOne(testDoc);
  console.log(`✅ Data save verified! Inserted document ID: ${insertResult.insertedId}`);

  const foundDoc = await testCollection.findOne({ _id: insertResult.insertedId });
  console.log(`✅ Data read verified! Found document:`, foundDoc);

  // Clean up test document
  await testCollection.deleteOne({ _id: insertResult.insertedId });
  console.log(`✅ Test cleanup complete.`);

  await mongoose.disconnect();
  console.log(`✅ Disconnected cleanly. Database "interview" is ready to save data!`);
}

main().catch((err) => {
  console.error('❌ MongoDB check error:', err);
  process.exit(1);
});
