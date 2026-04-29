# 🎵 Spotify Clone — Backend

A production-grade REST API backend for a Spotify clone built with **Node.js**, **Express.js**, and **MongoDB**.

---

## 🗂 Project Structure

```
spotify-backend/
├── postman/
│   └── spotify.postman_collection.json
├── public/
│   └── temp/                  # Multer temp uploads
├── src/
│   ├── controllers/
│   │   ├── comment.controller.js
│   │   ├── like.controller.js
│   │   ├── playlist.controller.js
│   │   ├── song.controller.js
│   │   ├── subscription.controller.js
│   │   └── user.controller.js
│   ├── db/
│   │   └── index.js           # MongoDB connection
│   ├── middlewares/
│   │   ├── auth.middleware.js  # JWT verify, role guards
│   │   └── multer.middleware.js
│   ├── models/
│   │   ├── comment.model.js
│   │   ├── like.model.js
│   │   ├── playlist.model.js
│   │   ├── song.model.js
│   │   ├── subscription.js
│   │   └── user.model.js
│   ├── routes/
│   │   ├── comment.routes.js
│   │   ├── like.routes.js
│   │   ├── playlist.router.js
│   │   ├── song.routers.js
│   │   ├── subscription.routrs.js
│   │   └── user.routes.js
│   ├── utils/
│   │   ├── ApiError.js
│   │   ├── Apiresponse.js
│   │   └── asynchandler.js
│   ├── app.js
│   ├── constants.js
│   └── index.js
├── .env
├── .gitignore
└── package.json
```

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Edit `.env` with your values:
```env
PORT=8000
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net
CORS_ORIGIN=http://localhost:3000

ACCESS_TOKEN_SECRET=your_secret
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_SECRET=your_refresh_secret
REFRESH_TOKEN_EXPIRY=10d

# (No Cloudinary required) Local uploads are stored under `public/`
```

### 3. Run Development Server
```bash
npm run dev
```

---

## 🔐 Authentication

JWT-based auth with **Access Token** (short-lived) + **Refresh Token** (long-lived).

| Header | Value |
|--------|-------|
| `Authorization` | `Bearer <accessToken>` |

Tokens also stored in **httpOnly cookies**.

---

## 📡 API Endpoints

### Users `/api/v1/users`
| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/register` | ❌ | Register with avatar upload |
| POST | `/login` | ❌ | Login, get tokens |
| POST | `/logout` | ✅ | Clear tokens |
| POST | `/refresh-token` | ❌ | Refresh access token |
| GET | `/current-user` | ✅ | Get logged in user |
| PATCH | `/update-account` | ✅ | Update name/email |
| PATCH | `/avatar` | ✅ | Update avatar |
| GET | `/channel/:username` | ❌ | Artist profile |
| GET | `/history` | ✅ | Liked songs history |

### Songs `/api/v1/songs`
| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/` | Optional | Get all songs (paginated) |
| POST | `/` | ✅ Artist | Upload song + thumbnail |
| GET | `/:songId` | Optional | Get song + increment plays |
| PATCH | `/:songId` | ✅ Owner | Update song |
| DELETE | `/:songId` | ✅ Owner | Delete song |
| PATCH | `/toggle/publish/:songId` | ✅ Owner | Toggle published |

### Playlists `/api/v1/playlists`
| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/` | ✅ | Create playlist |
| GET | `/:playlistId` | Optional | Get playlist |
| PATCH | `/:playlistId` | ✅ Owner | Update playlist |
| DELETE | `/:playlistId` | ✅ Owner | Delete playlist |
| GET | `/user/:userId` | Optional | User's playlists |
| PATCH | `/add/:songId/:playlistId` | ✅ | Add song |
| PATCH | `/remove/:songId/:playlistId` | ✅ | Remove song |

### Likes `/api/v1/likes`
| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/toggle/song/:songId` | ✅ | Like/unlike song |
| POST | `/toggle/playlist/:playlistId` | ✅ | Like/unlike playlist |
| POST | `/toggle/comment/:commentId` | ✅ | Like/unlike comment |
| GET | `/songs` | ✅ | Get all liked songs |

### Comments `/api/v1/comments`
| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/song/:songId` | Optional | Get comments (paginated) |
| POST | `/song/:songId` | ✅ | Add comment / reply |
| PATCH | `/c/:commentId` | ✅ Owner | Edit comment |
| DELETE | `/c/:commentId` | ✅ Owner | Delete comment + replies |

### Subscriptions `/api/v1/subscriptions`
| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/c/:channelId` | ✅ | Follow/unfollow artist |
| GET | `/c/:channelId` | ✅ | Get artist's followers |
| GET | `/u/:subscriberId` | ✅ | Get who user follows |

---

## 🛠 Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB + Mongoose
- **Auth**: JWT (jsonwebtoken) + bcryptjs
- **File Storage**: Multer (local uploads served from `public/`)
- **Pagination**: mongoose-aggregate-paginate-v2
