import mongoose from "mongoose";
import { Subscription } from "../models/subscription.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/Apiresponse.js";
import { asyncHandler } from "../utils/asynchandler.js";

// ─── Toggle Follow / Unfollow Artist ─────────────────────────────────────────
export const toggleSubscription = asyncHandler(async (req, res) => {
  const { channelId } = req.params;
  if (!mongoose.isValidObjectId(channelId)) throw new ApiError(400, "Invalid channel ID");
  if (channelId === req.user._id.toString()) {
    throw new ApiError(400, "You cannot follow yourself");
  }

  const channel = await User.findById(channelId);
  if (!channel) throw new ApiError(404, "Channel/Artist not found");

  const existing = await Subscription.findOne({
    subscriber: req.user._id,
    channel: channelId,
  });

  if (existing) {
    await Subscription.findByIdAndDelete(existing._id);
    return res.status(200).json(new ApiResponse(200, { isSubscribed: false }, "Unfollowed successfully"));
  }

  await Subscription.create({ subscriber: req.user._id, channel: channelId });
  return res.status(200).json(new ApiResponse(200, { isSubscribed: true }, "Followed successfully"));
});

// ─── Get Channel Subscribers ──────────────────────────────────────────────────
export const getUserChannelSubscribers = asyncHandler(async (req, res) => {
  const { channelId } = req.params;
  if (!mongoose.isValidObjectId(channelId)) throw new ApiError(400, "Invalid channel ID");

  const subscribers = await Subscription.aggregate([
    { $match: { channel: new mongoose.Types.ObjectId(channelId) } },
    {
      $lookup: {
        from: "users",
        localField: "subscriber",
        foreignField: "_id",
        as: "subscriber",
        pipeline: [{ $project: { fullName: 1, username: 1, avatar: 1 } }],
      },
    },
    { $addFields: { subscriber: { $first: "$subscriber" } } },
    { $replaceRoot: { newRoot: "$subscriber" } },
  ]);

  return res
    .status(200)
    .json(new ApiResponse(200, { subscribers, count: subscribers.length }, "Subscribers fetched"));
});

// ─── Get Channels a User Has Subscribed To ────────────────────────────────────
export const getSubscribedChannels = asyncHandler(async (req, res) => {
  const { subscriberId } = req.params;
  if (!mongoose.isValidObjectId(subscriberId)) throw new ApiError(400, "Invalid subscriber ID");

  const channels = await Subscription.aggregate([
    { $match: { subscriber: new mongoose.Types.ObjectId(subscriberId) } },
    {
      $lookup: {
        from: "users",
        localField: "channel",
        foreignField: "_id",
        as: "channel",
        pipeline: [
          { $project: { fullName: 1, username: 1, avatar: 1 } },
          {
            $lookup: {
              from: "subscriptions",
              localField: "_id",
              foreignField: "channel",
              as: "followers",
            },
          },
          { $addFields: { followersCount: { $size: "$followers" } } },
          { $project: { followers: 0 } },
        ],
      },
    },
    { $addFields: { channel: { $first: "$channel" } } },
    { $replaceRoot: { newRoot: "$channel" } },
  ]);

  return res
    .status(200)
    .json(new ApiResponse(200, { channels, count: channels.length }, "Subscribed channels fetched"));
});
