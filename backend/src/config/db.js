import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Connects to MongoDB using the configured URI.
 */
export async function connectDatabase() {
  await mongoose.connect(env.mongodbUri);
}
