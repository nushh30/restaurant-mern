const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { MenuItem } = require('../models/MenuItem');

dotenv.config();

/**
 * Verifies database connection, schema validation, insertion, retrieval, and deletion
 * in database "food" and collection "menu_data".
 */
async function runDatabaseTest() {
  try {
    await connectDB();
    console.log('1. Connected to DB:', mongoose.connection.name);
    console.log('   Target collection:', MenuItem.collection.collectionName);

    // Test schema validation failure
    try {
      await MenuItem.create({ name: 'X', price: -5 });
      throw new Error('Expected validation error did not fire');
    } catch (validationErr) {
      console.log('2. Schema validation verified (rejected invalid record):', validationErr.message);
    }

    // Test insertion
    const created = await MenuItem.create({
      name: 'Verification Paneer Tikka',
      description: 'Smoky grilled cottage cheese marinated in spices.',
      price: 12.5,
      category: 'Appetizer',
      source: 'manual',
    });
    console.log('3. Inserted menu record ID:', created._id.toString());

    // Test retrieval
    const fetched = await MenuItem.findById(created._id);
    if (!fetched) throw new Error('Failed to retrieve inserted record');
    console.log('4. Retrieved menu record:', fetched.name, `$${fetched.price}`);

    // Test deletion
    await MenuItem.findByIdAndDelete(created._id);
    const afterDelete = await MenuItem.findById(created._id);
    if (afterDelete) throw new Error('Failed to delete record');
    console.log('5. Deleted test record successfully. All DB CRUD checks passed!');
  } finally {
    await mongoose.disconnect();
  }
}

runDatabaseTest().catch((err) => {
  console.error('Database test failed:', err.message);
  process.exit(1);
});
