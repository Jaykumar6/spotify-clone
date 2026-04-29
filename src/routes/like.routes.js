import { Router } from "express";
import {
  toggleSongLike,
  togglePlaylistLike,
  toggleCommentLike,
  getLikedSongs,
} from "../controllers/like.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(verifyJWT); // All like routes require auth

router.route("/toggle/song/:songId").post(toggleSongLike);
router.route("/toggle/playlist/:playlistId").post(togglePlaylistLike);
router.route("/toggle/comment/:commentId").post(toggleCommentLike);
router.route("/songs").get(getLikedSongs);

export default router;
