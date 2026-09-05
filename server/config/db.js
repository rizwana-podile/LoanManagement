const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

let mongod = null;

const connectDB = async () => {
  try {
    let mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;

    if (!mongoUri) {
      console.log('[DB] No MONGO_URI or MONGODB_URI provided. Initializing embedded MongoDB server...');
      try {
        const { MongoMemoryServer } = require('mongodb-memory-server');
        
        // Ensure data directory exists if we want persistence or default in-memory
        const dataDir = path.join(__dirname, '../.mongo-data');
        if (!fs.existsSync(dataDir)) {
          fs.mkdirSync(dataDir, { recursive: true });
        }

        try {
          mongod = await MongoMemoryServer.create({
            instance: {
              dbPath: dataDir,
              storageEngine: 'wiredTiger'
            }
          });
        } catch (dirErr) {
          console.warn('[DB] Persistent embedded instance failed, falling back to pure in-memory:', dirErr.message);
          mongod = await MongoMemoryServer.create();
        }

        mongoUri = mongod.getUri();
        console.log(`[DB] Embedded MongoDB running at: ${mongoUri}`);
      } catch (memErr) {
        console.warn('[DB] Could not launch mongodb-memory-server directly:', memErr.message);
        mongoUri = 'mongodb://127.0.0.1:27017/loan_management_system';
      }
    }

    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000
    });
    console.log(`[DB] MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error(`[DB] Connection error: ${error.message}`);
    // If external/URI failed and mongod not started yet, try fallback
    if (!mongod) {
      try {
        console.log('[DB] Attempting fallback to in-memory MongoDB...');
        const { MongoMemoryServer } = require('mongodb-memory-server');
        mongod = await MongoMemoryServer.create();
        const fallbackUri = mongod.getUri();
        const conn = await mongoose.connect(fallbackUri);
        console.log(`[DB] Fallback MongoDB Connected: ${fallbackUri}`);
        return conn;
      } catch (fbErr) {
        console.error('[DB] Complete database connection failure:', fbErr.message);
        process.exit(1);
      }
    }
    process.exit(1);
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
  } catch (err) {
    console.error('[DB] Disconnect error:', err);
  }
};

module.exports = { connectDB, disconnectDB };
