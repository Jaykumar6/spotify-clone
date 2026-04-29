import multer from "multer";
import path from "path";
import { ApiError } from "../utils/ApiError.js";
import {
  ALLOWED_AUDIO_FORMATS,
  ALLOWED_IMAGE_FORMATS,
  MAX_AUDIO_SIZE_MB,
  MAX_IMAGE_SIZE_MB,
} from "../constants.js";

// ─── Disk Storage (temp folder for uploads) ─────────────────────────────────
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "./public/temp");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname));
  },
});

// ─── File Filter ──────────────────────────────────────────────────────────────
const fileFilter = (allowedTypes) => (req, file, cb) => {
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new ApiError(
        400,
        `Invalid file type: ${file.mimetype}. Allowed: ${allowedTypes.join(", ")}`
      ),
      false
    );
  }
};

// ─── Upload Configs ───────────────────────────────────────────────────────────
export const uploadImage = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_SIZE_MB * 1024 * 1024 },
  fileFilter: fileFilter(ALLOWED_IMAGE_FORMATS),
});

export const uploadAudio = multer({
  storage,
  limits: { fileSize: MAX_AUDIO_SIZE_MB * 1024 * 1024 },
  fileFilter: fileFilter(ALLOWED_AUDIO_FORMATS),
});

// For song upload: audio + thumbnail together
export const uploadSongFiles = multer({
  storage,
  limits: { fileSize: MAX_AUDIO_SIZE_MB * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [...ALLOWED_AUDIO_FORMATS, ...ALLOWED_IMAGE_FORMATS];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ApiError(400, `Invalid file type: ${file.mimetype}`), false);
    }
  },
});
