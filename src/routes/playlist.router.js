import { Router } from "express";
import {
  createPlaylist,
  getUserPlaylists,
  getPlaylistById,
  addSongToPlaylist,
  removeSongFromPlaylist,
  updatePlaylist,
  deletePlaylist,
} from "../controllers/playlist.controller.js";
import { verifyJWT, optionalAuth } from "../middlewares/auth.middleware.js";
import { uploadImage } from "../middlewares/multer.middleware.js";

const router = Router();

// ─── Public Routes ────────────────────────────────────────────────────────────
router.route("/:playlistId").get(optionalAuth, getPlaylistById);
router.route("/user/:userId").get(optionalAuth, getUserPlaylists);

// ─── Protected Routes ─────────────────────────────────────────────────────────
router.use(verifyJWT);

router.route("/").post(uploadImage.single("coverImage"), createPlaylist);

router
  .route("/:playlistId")
  .patch(uploadImage.single("coverImage"), updatePlaylist)
  .delete(deletePlaylist);

router.route("/add/:songId/:playlistId").patch(addSongToPlaylist);
router.route("/remove/:songId/:playlistId").patch(removeSongFromPlaylist);

export default router;
