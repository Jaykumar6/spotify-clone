import mongoose from "mongoose";
import { Song } from "../models/song.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/Apiresponse.js";
import { asyncHandler } from "../utils/asynchandler.js";
import fs from "fs";
import path from "path";

// ─── Upload / Publish Song ────────────────────────────────────────────────────
export const publishSong = asyncHandler(async (req, res) => {
  const { title, description, genre, language, album, tags } = req.body;

  if (!title?.trim()) throw new ApiError(400, "Title is required");

  const audioLocalPath = req.files?.audioFile?.[0]?.path;
  const thumbnailLocalPath = req.files?.thumbnail?.[0]?.path;

  if (!audioLocalPath) throw new ApiError(400, "Audio file is required");
  if (!thumbnailLocalPath) throw new ApiError(400, "Thumbnail is required");

  // move files from temp to public folders
  const audioFilename = path.basename(audioLocalPath);
  const thumbFilename = path.basename(thumbnailLocalPath);
  const songsDir = path.join("public", "songs");
  const thumbsDir = path.join("public", "thumbnails");
  if (!fs.existsSync(songsDir)) fs.mkdirSync(songsDir, { recursive: true });
  if (!fs.existsSync(thumbsDir)) fs.mkdirSync(thumbsDir, { recursive: true });
  const audioDest = path.join(songsDir, audioFilename);
  const thumbDest = path.join(thumbsDir, thumbFilename);
  fs.renameSync(audioLocalPath, audioDest);
  fs.renameSync(thumbnailLocalPath, thumbDest);

  const song = await Song.create({
    title,
    description: description || "",
    audioFile: `/songs/${audioFilename}`,
    audioPublicId: "",
    thumbnail: `/thumbnails/${thumbFilename}`,
    thumbnailPublicId: "",
    duration: 0,
    artist: req.user._id,
    genre: genre || "Unknown",
    language: language || "English",
    album: album || "",
    tags: tags ? tags.split(",").map((t) => t.trim()) : [],
  });

  return res.status(201).json(new ApiResponse(201, song, "Song published successfully"));
});

// ─── Get All Songs (paginated) ────────────────────────────────────────────────
export const getAllSongs = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    query,
    sortBy = "createdAt",
    sortType = "desc",
    genre,
    artistId,
  } = req.query;

  const pipeline = [];

  // Full-text search
  if (query) {
    pipeline.push({ $search: { index: "default", text: { query, path: ["title", "description"] } } });
  }

  // Filters
  const matchStage = { isPublished: true };
  if (genre) matchStage.genre = genre;
  if (artistId) matchStage.artist = new mongoose.Types.ObjectId(artistId);
  pipeline.push({ $match: matchStage });

  // Lookup artist
  pipeline.push({
    $lookup: {
      from: "users",
      localField: "artist",
      foreignField: "_id",
      as: "artist",
      pipeline: [{ $project: { fullName: 1, username: 1, avatar: 1 } }],
    },
  });
  pipeline.push({ $addFields: { artist: { $first: "$artist" } } });

  // Sort
  pipeline.push({ $sort: { [sortBy]: sortType === "asc" ? 1 : -1 } });

  const options = { page: parseInt(page), limit: parseInt(limit) };
  const songs = await Song.aggregatePaginate(Song.aggregate(pipeline), options);

  return res.status(200).json(new ApiResponse(200, songs, "Songs fetched successfully"));
});

// ─── Get Song By ID ───────────────────────────────────────────────────────────
export const getSongById = asyncHandler(async (req, res) => {
  const { songId } = req.params;
  if (!mongoose.isValidObjectId(songId)) throw new ApiError(400, "Invalid song ID");

  const song = await Song.aggregate([
    { $match: { _id: new mongoose.Types.ObjectId(songId), isPublished: true } },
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
    {
      $lookup: {
        from: "likes",
        localField: "_id",
        foreignField: "song",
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
  ]);

  if (!song.length) throw new ApiError(404, "Song not found");

  // Increment play count
  await Song.findByIdAndUpdate(songId, { $inc: { plays: 1 } });

  return res.status(200).json(new ApiResponse(200, song[0], "Song fetched successfully"));
});

// ─── Update Song Details ──────────────────────────────────────────────────────
export const updateSong = asyncHandler(async (req, res) => {
  const { songId } = req.params;
  if (!mongoose.isValidObjectId(songId)) throw new ApiError(400, "Invalid song ID");

  const song = await Song.findById(songId);
  if (!song) throw new ApiError(404, "Song not found");
  if (song.artist.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not authorized to update this song");
  }

  const { title, description, genre, language, album, isPublished } = req.body;
  const thumbnailLocalPath = req.file?.path;

  const updateData = {};
  if (title) updateData.title = title;
  if (description !== undefined) updateData.description = description;
  if (genre) updateData.genre = genre;
  if (language) updateData.language = language;
  if (album !== undefined) updateData.album = album;
  if (isPublished !== undefined) updateData.isPublished = isPublished;

  if (thumbnailLocalPath) {
    const filename = path.basename(thumbnailLocalPath);
    const destDir = path.join("public", "thumbnails");
    if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
    const destPath = path.join(destDir, filename);
    fs.renameSync(thumbnailLocalPath, destPath);

    // delete old local thumbnail if present
    if (song.thumbnail && song.thumbnail.startsWith("/thumbnails/")) {
      const oldPath = path.join("public", song.thumbnail.replace(/^\//, ""));
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    updateData.thumbnail = `/thumbnails/${filename}`;
    updateData.thumbnailPublicId = "";
  }

  const updatedSong = await Song.findByIdAndUpdate(songId, { $set: updateData }, { new: true });

  return res.status(200).json(new ApiResponse(200, updatedSong, "Song updated successfully"));
});

// ─── Delete Song ──────────────────────────────────────────────────────────────
export const deleteSong = asyncHandler(async (req, res) => {
  const { songId } = req.params;
  if (!mongoose.isValidObjectId(songId)) throw new ApiError(400, "Invalid song ID");

  const song = await Song.findById(songId);
  if (!song) throw new ApiError(404, "Song not found");
  if (song.artist.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not authorized to delete this song");
  }

  // delete local files if present
  if (song.audioFile && song.audioFile.startsWith("/songs/")) {
    const p = path.join("public", song.audioFile.replace(/^\//, ""));
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }
  if (song.thumbnail && song.thumbnail.startsWith("/thumbnails/")) {
    const p = path.join("public", song.thumbnail.replace(/^\//, ""));
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }

  await Song.findByIdAndDelete(songId);

  return res.status(200).json(new ApiResponse(200, {}, "Song deleted successfully"));
});

// ─── Toggle Publish Status ────────────────────────────────────────────────────
export const togglePublishStatus = asyncHandler(async (req, res) => {
  const { songId } = req.params;
  if (!mongoose.isValidObjectId(songId)) throw new ApiError(400, "Invalid song ID");

  const song = await Song.findById(songId);
  if (!song) throw new ApiError(404, "Song not found");
  if (song.artist.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Unauthorized");
  }

  song.isPublished = !song.isPublished;
  await song.save({ validateBeforeSave: false });

  return res
    .status(200)
    .json(new ApiResponse(200, { isPublished: song.isPublished }, "Publish status toggled"));
});
