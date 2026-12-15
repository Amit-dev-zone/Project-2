import mongoose from 'mongoose';
import { USER_ROLES } from '../../domain/entities/User.js';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: Object.values(USER_ROLES),
      required: true,
      default: USER_ROLES.STUDENT,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

export const UserModel = mongoose.model('User', userSchema);
