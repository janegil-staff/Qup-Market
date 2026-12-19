// apps/api/src/models/User.js
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const stripeSchema = new mongoose.Schema(
  {
    accountId: { type: String, index: true },
    detailsSubmitted: { type: Boolean, default: false },
    chargesEnabled: { type: Boolean, default: false },
    payoutsEnabled: { type: Boolean, default: false },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 8, select: false },
    country: { type: String, default: 'NO', uppercase: true, minlength: 2, maxlength: 2 },
    stripe: { type: stripeSchema, default: () => ({}) },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    pushTokens: { type: [String], default: [], select: false },
    // Password reset: we store only a hash of the token
    passwordResetHash: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    // Tokens issued before this time are rejected (set when the password changes)
    passwordChangedAt: Date,
    // user = normal account, moderator = admin dashboard without role changes, admin = everything
    role: { type: String, enum: ['user', 'moderator', 'admin'], default: 'user', index: true },
    blockedAt: Date,
    blockedReason: { type: String, maxlength: 300 },
    deletedAt: Date,
  },
  { timestamps: true }
);

// Mongoose 9: async hooks finish when the promise resolves – no next()
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
  if (!this.isNew) this.passwordChangedAt = new Date(Date.now() - 1000);
});

userSchema.methods.checkPassword = function checkPassword(plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.virtual('canSell').get(function canSell() {
  return Boolean(this.stripe?.accountId && this.stripe.detailsSubmitted && this.stripe.payoutsEnabled);
});

userSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

// Demo data from the admin panel (removed again with "Remove demo data")
userSchema.add({ isSeed: { type: Boolean, index: true } });

export default mongoose.model('User', userSchema);
