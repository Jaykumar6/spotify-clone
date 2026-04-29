import { Router } from "express";
import {
  publishSong,
  getAllSongs,
  getSongById,
  updateSong,
  deleteSong,
  togglePublishStatus,
} from "../controllers/song.controller.js";
import { verifyJWT, optionalAuth, requireArtist } from "../middlewares/auth.middleware.js";
import { uploadSongFiles, uploadImage } from "../middlewares/multer.middleware.js";

const router = Router();

// ─── Public Routes ────────────────────────────────────────────────────────────
router.route("/").get(optionalAuth, getAllSongs);
router.route("/:songId").get(optionalAuth, getSongById);

// ─── Protected Routes ─────────────────────────────────────────────────────────
router.use(verifyJWT);

router.route("/").post(
  requireArtist,
  uploadSongFiles.fields([
    { name: "audioFile", maxCount: 1 },
    { name: "thumbnail", maxCount: 1 },
  ]),
  publishSong
);

router
  .route("/:songId")
  .patch(uploadImage.single("thumbnail"), updateSong)
  .delete(deleteSong);

router.route("/toggle/publish/:songId").patch(togglePublishStatus);

export default router;
