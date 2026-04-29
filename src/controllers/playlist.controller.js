import mongoose from "mongoose";
import { Playlist } from "../models/playlist.model.js";
import { Song } from "../models/song.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/Apiresponse.js";
import { asyncHandler } from "../utils/asynchandler.js";
import fs from "fs";
import path from "path";
import { PLAYLIST_VISIBILITY } from "../constants.js";

// ─── Create Playlist ──────────────────────────────────────────────────────────
export const createPlaylist = asyncHandler(async (req, res) => {
  const { name, description, visibility } = req.body;
  if (!name?.trim()) throw new ApiError(400, "Playlist name is required");

  const coverLocalPath = req.file?.path;
  let coverImage = "", coverImagePublicId = "";

  if (coverLocalPath) {
    const filename = path.basename(coverLocalPath);
    const destDir = path.join("public", "playlists");
    if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
    const destPath = path.join(destDir, filename);
    fs.renameSync(coverLocalPath, destPath);
    coverImage = `/playlists/${filename}`;
    coverImagePublicId = "";
  }

  const playlist = await Playlist.create({
    name,
    description: description || "",
    visibility: visibility || PLAYLIST_VISIBILITY.PRIVATE,
    owner: req.user._id,
    coverImage,
    coverImagePublicId,
  });

  return res.status(201).json(new ApiResponse(201, playlist, "Playlist created successfully"));
});

// ─── Get User Playlists ───────────────────────────────────────────────────────
export const getUserPlaylists = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  if (!mongoose.isValidObjectId(userId)) throw new ApiError(400, "Invalid user ID");

  const isOwner = req.user?._id.toString() === userId;
  const visibilityFilter = isOwner
    ? {}
    : { visibility: PLAYLIST_VISIBILITY.PUBLIC };

  const playlists = await Playlist.aggregate([
    { $match: { owner: new mongoose.Types.ObjectId(userId), ...visibilityFilter } },
    {
      $lookup: {
        from: "songs",
        localField: "songs",
        foreignField: "_id",
        as: "songs",
        pipeline: [{ $project: { title: 1, thumbnail: 1, duration: 1 } }],
      },
    },
    {
      $addFields: {
        songsCount: { $size: "$songs" },
        totalDuration: { $sum: "$songs.duration" },
      },
    },
    { $project: { songs: 0 } },
    { $sort: { createdAt: -1 } },
  ]);

  return res.status(200).json(new ApiResponse(200, playlists, "Playlists fetched successfully"));
});

// ─── Get Playlist By ID ───────────────────────────────────────────────────────
export const getPlaylistById = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;
  if (!mongoose.isValidObjectId(playlistId)) throw new ApiError(400, "Invalid playlist ID");

  const playlist = await Playlist.aggregate([
    { $match: { _id: new mongoose.Types.ObjectId(playlistId) } },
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
        from: "songs",
        localField: "songs",
        foreignField: "_id",
        as: "songs",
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
        ],
      },
    },
    {
      $addFields: {
        songsCount: { $size: "$songs" },
        totalDuration: { $sum: "$songs.duration" },
      },
    },
  ]);

  if (!playlist.length) throw new ApiError(404, "Playlist not found");

  const p = playlist[0];

  // Access control
  if (
    p.visibility === PLAYLIST_VISIBILITY.PRIVATE &&
    p.owner._id.toString() !== req.user?._id.toString()
  ) {
    throw new ApiError(403, "This playlist is private");
  }

  return res.status(200).json(new ApiResponse(200, p, "Playlist fetched successfully"));
});

// ─── Add Song to Playlist ─────────────────────────────────────────────────────
export const addSongToPlaylist = asyncHandler(async (req, res) => {
  const { playlistId, songId } = req.params;

  const playlist = await Playlist.findById(playlistId);
  if (!playlist) throw new ApiError(404, "Playlist not found");
  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Unauthorized");
  }

  const song = await Song.findById(songId);
  if (!song) throw new ApiError(404, "Song not found");

  if (playlist.songs.includes(songId)) {
    throw new ApiError(400, "Song already in playlist");
  }

  playlist.songs.push(songId);
  await playlist.save();

  return res.status(200).json(new ApiResponse(200, playlist, "Song added to playlist"));
});

// ─── Remove Song from Playlist ────────────────────────────────────────────────
export const removeSongFromPlaylist = asyncHandler(async (req, res) => {
  const { playlistId, songId } = req.params;

  const playlist = await Playlist.findById(playlistId);
  if (!playlist) throw new ApiError(404, "Playlist not found");
  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Unauthorized");
  }

  playlist.songs = playlist.songs.filter((s) => s.toString() !== songId);
  await playlist.save();

  return res.status(200).json(new ApiResponse(200, playlist, "Song removed from playlist"));
});

// ─── Update Playlist ──────────────────────────────────────────────────────────
export const updatePlaylist = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;
  const { name, description, visibility } = req.body;

  const playlist = await Playlist.findById(playlistId);
  if (!playlist) throw new ApiError(404, "Playlist not found");
  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Unauthorized");
  }

  const coverLocalPath = req.file?.path;
  if (coverLocalPath) {
    const filename = path.basename(coverLocalPath);
    const destDir = path.join("public", "playlists");
    if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
    const destPath = path.join(destDir, filename);
    fs.renameSync(coverLocalPath, destPath);

    // remove old local cover image if present
    if (playlist.coverImage && playlist.coverImage.startsWith("/playlists/")) {
      const oldPath = path.join("public", playlist.coverImage.replace(/^\//, ""));
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    playlist.coverImage = `/playlists/${filename}`;
    playlist.coverImagePublicId = "";
  }

  if (name) playlist.name = name;
  if (description !== undefined) playlist.description = description;
  if (visibility) playlist.visibility = visibility;

  await playlist.save();

  return res.status(200).json(new ApiResponse(200, playlist, "Playlist updated successfully"));
});

// ─── Delete Playlist ──────────────────────────────────────────────────────────
export const deletePlaylist = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;

  const playlist = await Playlist.findById(playlistId);
  if (!playlist) throw new ApiError(404, "Playlist not found");
  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Unauthorized");
  }

  if (playlist.coverImage && playlist.coverImage.startsWith("/playlists/")) {
    const oldPath = path.join("public", playlist.coverImage.replace(/^\//, ""));
    if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
  }

  await Playlist.findByIdAndDelete(playlistId);

  return res.status(200).json(new ApiResponse(200, {}, "Playlist deleted successfully"));
});
