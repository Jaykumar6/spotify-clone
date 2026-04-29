import mongoose, { Schema } from "mongoose";
import { SUBSCRIPTION_PLANS } from "../constants.js";

// Artist follower / subscription model
// "subscriber" follows/subscribes to a "channel" (artist/user)
const subscriptionSchema = new Schema(
  {
    subscriber: {
      type: Schema.Types.ObjectId, // The user who is following
      ref: "User",
      required: true,
    },
    channel: {
      type: Schema.Types.ObjectId, // The artist/user being followed
      ref: "User",
      required: true,
    },
    plan: {
      type: String,
      enum: Object.values(SUBSCRIPTION_PLANS),
      default: SUBSCRIPTION_PLANS.FREE,
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    endDate: {
      type: Date,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// A user can only follow an artist once
subscriptionSchema.index({ subscriber: 1, channel: 1 }, { unique: true });

export const Subscription = mongoose.model("Subscription", subscriptionSchema);
