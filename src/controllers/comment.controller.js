import mongoose from "mongoose";
import { Comment } from "../models/comment.model.js";
import { Song } from "../models/song.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/Apiresponse.js";
import { asyncHandler } from "../utils/asynchandler.js";

// ─── Get Song Comments ────────────────────────────────────────────────────────
export const getSongComments = asyncHandler(async (req, res) => {
  const { songId } = req.params;
  const { page = 1, limit = 10 } = req.query;

  if (!mongoose.isValidObjectId(songId)) throw new ApiError(400, "Invalid song ID");

  const song = await Song.findById(songId);
  if (!song) throw new ApiError(404, "Song not found");

  const pipeline = [
    { $match: { song: new mongoose.Types.ObjectId(songId), parentComment: null } },
    {
      $lookup: {
        from: "users",
        localField: "owner",
        foreignField: "_id",
        as: "owner",
        pipeline: [{ $project: { fullName: 1, username: 1, avatar: 1 } }],
      },
    },
    { $addFields: { owner: { $first: "$owner" } } },
    {
      $lookup: {
        from: "likes",
        localField: "_id",
        foreignField: "comment",
        as: "likes",
      },
    },
    {
      $addFields: {
        likesCount: { $size: "$likes" },
        isLiked: {
          $cond: {
            if: { $in: [req.user?._id, "$likes.likedBy"] },
            then: true,
            else: false,
          },
        },
      },
    },
    { $project: { likes: 0 } },
    { $sort: { createdAt: -1 } },
  ];

  const options = { page: parseInt(page), limit: parseInt(limit) };
  const comments = await Comment.aggregatePaginate(Comment.aggregate(pipeline), options);

  return res.status(200).json(new ApiResponse(200, comments, "Comments fetched"));
});

// ─── Add Comment ──────────────────────────────────────────────────────────────
export const addComment = asyncHandler(async (req, res) => {
  const { songId } = req.params;
  const { content, parentCommentId } = req.body;

  if (!mongoose.isValidObjectId(songId)) throw new ApiError(400, "Invalid song ID");
  if (!content?.trim()) throw new ApiError(400, "Comment content is required");

  const song = await Song.findById(songId);
  if (!song) throw new ApiError(404, "Song not found");

  const commentData = { content, song: songId, owner: req.user._id };

  if (parentCommentId) {
    if (!mongoose.isValidObjectId(parentCommentId)) throw new ApiError(400, "Invalid parent comment ID");
    const parent = await Comment.findById(parentCommentId);
    if (!parent) throw new ApiError(404, "Parent comment not found");
    commentData.parentComment = parentCommentId;
  }

  const comment = await Comment.create(commentData);
  const populated = await Comment.findById(comment._id).populate("owner", "fullName username avatar");

  return res.status(201).json(new ApiResponse(201, populated, "Comment added successfully"));
});

// ─── Update Comment ───────────────────────────────────────────────────────────
export const updateComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  const { content } = req.body;

  if (!mongoose.isValidObjectId(commentId)) throw new ApiError(400, "Invalid comment ID");
  if (!content?.trim()) throw new ApiError(400, "Content is required");

  const comment = await Comment.findById(commentId);
  if (!comment) throw new ApiError(404, "Comment not found");
  if (comment.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Unauthorized to edit this comment");
  }

  comment.content = content;
  comment.isEdited = true;
  await comment.save();

  return res.status(200).json(new ApiResponse(200, comment, "Comment updated successfully"));
});

// ─── Delete Comment ───────────────────────────────────────────────────────────
export const deleteComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  if (!mongoose.isValidObjectId(commentId)) throw new ApiError(400, "Invalid comment ID");

  const comment = await Comment.findById(commentId);
  if (!comment) throw new ApiError(404, "Comment not found");
  if (comment.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Unauthorized to delete this comment");
  }

  // Delete comment and all its replies
  await Comment.deleteMany({ $or: [{ _id: commentId }, { parentComment: commentId }] });

  return res.status(200).json(new ApiResponse(200, {}, "Comment deleted successfully"));
});
