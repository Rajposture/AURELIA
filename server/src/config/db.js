import mongoose from "mongoose";

let isConnected = false;

export async function connectDatabase(uri) {
  if (!uri) {
    console.warn("[db] MONGODB_URI not set — running in memory-fallback mode for read-only catalog.");
    return false;
  }

  mongoose.set("strictQuery", true);

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
      socketTimeoutMS: 45000
    });
    isConnected = true;
    console.log(`[db] MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
    return true;
  } catch (err) {
    isConnected = false;
    console.error(`[db] MongoDB connection error: ${err.message}`);
    if (process.env.NODE_ENV === "production") {
      throw err;
    }
    return false;
  }
}

export function getDbState() {
  const states = { 0: "disconnected", 1: "connected", 2: "connecting", 3: "disconnecting" };
  return {
    connected: isConnected && mongoose.connection.readyState === 1,
    state: states[mongoose.connection.readyState] || "unknown"
  };
}
