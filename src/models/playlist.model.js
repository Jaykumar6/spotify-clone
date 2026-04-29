import mongoose, { Schema } from "mongoose";
import { PLAYLIST_VISIBILITY } from "../constants.js";

const playlistSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    songs: [
      {
        type: Schema.Types.ObjectId,
        ref: "Song",
      },
    ],
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    coverImage: {
      type: String,
      default: "",
    },
    coverImagePublicId: {
      type: String,
      default: "",
    },
    visibility: {
      type: String,
      enum: Object.values(PLAYLIST_VISIBILITY),
      default: PLAYLIST_VISIBILITY.PRIVATE,
    },
    collaborators: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    totalDuration: {
      type: Number, // in seconds
      default: 0,
    },
  },
  { timestamps: true }
);

export const Playlist = mongoose.model("Playlist", playlistSchema);
