import mongoose, { Schema } from 'mongoose';

export type UserRole = 'ADMIN' | 'WORKER';
export type UserStatus = 'PENDING' | 'ACTIVE' | 'REJECTED' | 'DEACTIVATED';

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['ADMIN', 'WORKER'], required: true },
    status: { type: String, enum: ['PENDING', 'ACTIVE', 'REJECTED', 'DEACTIVATED'], required: true },
    refreshTokens: { type: [String], default: [] },
  },
  { collection: 'users', timestamps: true }
);

userSchema.index({ role: 1, status: 1 });

export const User = mongoose.model('User', userSchema, 'users');
