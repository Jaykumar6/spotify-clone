import mongoose, { Schema } from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";

const songSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      default: "",
    },
    audioFile: {
      type: String, // File URL (served from public/)
      required: true,
    },
    audioPublicId: {
      type: String,
      required: false,
    },
    duration: {
      type: Number, // in seconds
      required: true,
    },
    artist: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    genre: {
      type: String,
      default: "Unknown",
      index: true,
    },
    language: {
      type: String,
      default: "English",
    },
    album: {
      type: String,
      default: "",
    },
    releaseDate: {
      type: Date,
      default: Date.now,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
    plays: {
      type: Number,
      default: 0,
    },
    tags: [{ type: String }],
  },
  { timestamps: true }
);

songSchema.plugin(mongooseAggregatePaginate);

export const Song = mongoose.model("Song", songSchema);
