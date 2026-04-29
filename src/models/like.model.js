import mongoose, { Schema } from "mongoose";

const likeSchema = new Schema(
  {
    song: {
      type: Schema.Types.ObjectId,
      ref: "Song",
    },
    playlist: {
      type: Schema.Types.ObjectId,
      ref: "Playlist",
    },
    comment: {
      type: Schema.Types.ObjectId,
      ref: "Comment",
    },
    likedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

// Ensure a user can only like something once
likeSchema.index({ song: 1, likedBy: 1 }, { unique: true, sparse: true });
likeSchema.index({ playlist: 1, likedBy: 1 }, { unique: true, sparse: true });
likeSchema.index({ comment: 1, likedBy: 1 }, { unique: true, sparse: true });

export const Like = mongoose.model("Like", likeSchema);
