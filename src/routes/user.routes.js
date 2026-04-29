import { Router } from "express";
import {
  registerUser,
  loginUser,
  logoutUser,
  refreshAccessToken,
  changeCurrentPassword,
  getCurrentUser,
  updateAccountDetails,
  updateUserAvatar,
  getUserChannelProfile,
  getListeningHistory,
} from "../controllers/user.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { uploadImage } from "../middlewares/multer.middleware.js";

const router = Router();

// ─── Public Routes ────────────────────────────────────────────────────────────
router.route("/register").post(uploadImage.fields([{ name: "avatar", maxCount: 1 }]), registerUser);
router.route("/login").post(loginUser);
router.route("/refresh-token").post(refreshAccessToken);
router.route("/channel/:username").get(getUserChannelProfile);

// ─── Protected Routes ─────────────────────────────────────────────────────────
router.use(verifyJWT); // All routes below require auth

router.route("/logout").post(logoutUser);
router.route("/change-password").post(changeCurrentPassword);
router.route("/current-user").get(getCurrentUser);
router.route("/update-account").patch(updateAccountDetails);
router.route("/avatar").patch(uploadImage.single("avatar"), updateUserAvatar);
router.route("/history").get(getListeningHistory);

export default router;
