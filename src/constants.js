export const DB_NAME = "spotify";

export const USER_ROLES = {
  USER: "user",
  ADMIN: "admin",
  ARTIST: "artist",
};

export const PLAYLIST_VISIBILITY = {
  PUBLIC: "public",
  PRIVATE: "private",
  COLLABORATIVE: "collaborative",
};

export const SUBSCRIPTION_PLANS = {
  FREE: "free",
  PREMIUM: "premium",
  FAMILY: "family",
  STUDENT: "student",
};

export const ALLOWED_AUDIO_FORMATS = ["audio/mpeg", "audio/wav", "audio/ogg", "audio/flac"];
export const ALLOWED_IMAGE_FORMATS = ["image/jpeg", "image/png", "image/webp"];

export const MAX_AUDIO_SIZE_MB = 50;
export const MAX_IMAGE_SIZE_MB = 5;

export const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
};
