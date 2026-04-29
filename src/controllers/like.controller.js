import mongoose from "mongoose";
import { Like } from "../models/like.model.js";
import { Song } from "../models/song.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/Apiresponse.js";
import { asyncHandler } from "../utils/asynchandler.js";

// ─── Toggle Song Like ─────────────────────────────────────────────────────────
export const toggleSongLike = asyncHandler(async (req, res) => {
  const { songId } = req.params;
  if (!mongoose.isValidObjectId(songId)) throw new ApiError(400, "Invalid song ID");

  const song = await Song.findById(songId);
  if (!song) throw new ApiError(404, "Song not found");

  const existingLike = await Like.findOne({ song: songId, likedBy: req.user._id });

  if (existingLike) {
    await Like.findByIdAndDelete(existingLike._id);
    return res.status(200).json(new ApiResponse(200, { isLiked: false }, "Song unliked"));
  }

  await Like.create({ song: songId, likedBy: req.user._id });
  return res.status(200).json(new ApiResponse(200, { isLiked: true }, "Song liked"));
});

// ─── Toggle Playlist Like ─────────────────────────────────────────────────────
export const togglePlaylistLike = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;
  if (!mongoose.isValidObjectId(playlistId)) throw new ApiError(400, "Invalid playlist ID");

  const existingLike = await Like.findOne({ playlist: playlistId, likedBy: req.user._id });

  if (existingLike) {
    await Like.findByIdAndDelete(existingLike._id);
    return res.status(200).json(new ApiResponse(200, { isLiked: false }, "Playlist unliked"));
  }

  await Like.create({ playlist: playlistId, likedBy: req.user._id });
  return res.status(200).json(new ApiResponse(200, { isLiked: true }, "Playlist liked"));
});

// ─── Toggle Comment Like ──────────────────────────────────────────────────────
export const toggleCommentLike = asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  if (!mongoose.isValidObjectId(commentId)) throw new ApiError(400, "Invalid comment ID");

  const existingLike = await Like.findOne({ comment: commentId, likedBy: req.user._id });

  if (existingLike) {
    await Like.findByIdAndDelete(existingLike._id);
    return res.status(200).json(new ApiResponse(200, { isLiked: false }, "Comment unliked"));
  }

  await Like.create({ comment: commentId, likedBy: req.user._id });
  return res.status(200).json(new ApiResponse(200, { isLiked: true }, "Comment liked"));
});

// ─── Get All Liked Songs ──────────────────────────────────────────────────────
export const getLikedSongs = asyncHandler(async (req, res) => {
  const likedSongs = await Like.aggregate([
    { $match: { likedBy: new mongoose.Types.ObjectId(req.user._id), song: { $exists: true } } },
    {
      $lookup: {
        from: "songs",
        localField: "song",
        foreignField: "_id",
        as: "song",
        pipeline: [
          {
            $lookup: {
              from: "users",
              localField: "artist",
              foreignField: "_id",
              as: "artist",
              pipeline: [{ $project: { fullName: 1, username: 1, avatar: 1 } }],
            },
          },
          { $addFields: { artist: { $first: "$artist" } } },
          { $match: { isPublished: true } },
        ],
      },
    },
    { $addFields: { song: { $first: "$song" } } },
    { $match: { song: { $ne: null } } },
    { $sort: { createdAt: -1 } },
    { $replaceRoot: { newRoot: "$song" } },
  ]);

  return res.status(200).json(new ApiResponse(200, likedSongs, "Liked songs fetched"));
});
