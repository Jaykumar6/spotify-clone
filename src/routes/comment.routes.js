import { Router } from "express";
import {
  getSongComments,
  addComment,
  updateComment,
  deleteComment,
} from "../controllers/comment.controller.js";
import { verifyJWT, optionalAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.route("/song/:songId").get(optionalAuth, getSongComments);

router.use(verifyJWT); // Routes below require auth

router.route("/song/:songId").post(addComment);
router.route("/c/:commentId").patch(updateComment).delete(deleteComment);

export default router;
