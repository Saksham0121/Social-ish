# Social-ish Backend

This backend now handles both app features and authentication. Firebase auth has been replaced with:

- JWT access tokens
- `bcrypt` password hashing
- Email + password signup/login
- Google OAuth token verification

## Features

- **Real-time Location Broadcasting**: Users can broadcast their location to find others nearby
- **Proximity Detection**: Find users within a specified distance radius
- **Connection Management**: Send, accept, and reject connection requests
- **Automatic Data Cleanup**: Expired location data is automatically removed
- **JWT Authentication**: Backend-issued tokens protect profile, friends, and interests routes
- **Google Sign-In**: Google ID tokens are verified server-side before issuing app JWTs

## Technology Stack

- **Node.js** with **Express.js** for the API server
- **MongoDB** with **Mongoose** for data storage and GeoSpatial queries
- **GeoJSON** for handling location data

## Setup Instructions

### Prerequisites

- Node.js (v14 or higher)
- MongoDB (v4.0 or higher)
- npm or yarn package manager

### Installation

1. Clone the repository:
   ```
   git clone <repository-url>
   cd nearby-finder-backend
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Create a `.env` file from the example:
   ```
   cp .env.example .env
   ```

4. Update the `.env` file with your MongoDB connection URI and auth settings:
   ```
   MONGODB_URI=mongodb://localhost:27017/socialish
   PORT=3001
   FRONTEND_URL=http://localhost:5173
   JWT_SECRET=replace-this-with-a-long-random-secret
   GOOGLE_CLIENT_ID=your-google-oauth-client-id
   PASSWORD_RESET_URL=http://localhost:5173/reset-password
   RESEND_API_KEY=re_your_resend_api_key
   RESEND_FROM_EMAIL=Social-ish <onboarding@resend.dev>
   ```

5. In the frontend folder, create its `.env` too:
   ```
   cp .env.example .env
   ```

6. Set the frontend env values:
   ```
   VITE_API_BASE_URL=http://localhost:3001
   VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id
   ```

7. Start the server:
   ```
   npm start
   ```

   For development with automatic restarts:
   ```
   npm run dev
   ```

## API Endpoints

### Auth API

- `POST /api/auth/signup` - Create account with email/password
- `POST /api/auth/login` - Login with username/email and password
- `POST /api/auth/google` - Exchange Google credential for app JWT
- `GET /api/auth/me` - Get current authenticated user
- `POST /api/auth/forgot-password` - Email a reset link
- `POST /api/auth/reset-password` - Set a new password with a valid reset token

### Users API

- `PUT /api/users/me` - Update current profile
- `GET /api/users/friends` - Get current user's friends
- `GET /api/users/search?q=...` - Search users
- `GET /api/users/discover` - Get suggested users

### Location API

- `POST /api/location/broadcast` - Broadcast user's current location
  - Body: `{ latitude, longitude }`

- `GET /api/users/discover-nearby` - Nearby people ranked by shared interests
  - Query params: `latitude`, `longitude`, `maxDistance`

### Events API

People at the same gathering join one event code and are matched with each other, no GPS needed. Events expire after 12 hours.

- `POST /api/events` - Start an event (creator joins automatically)
  - Body: `{ name? }` → `{ event: { code, name, expiresAt } }`
- `POST /api/events/join` - Join with a 6-character code
  - Body: `{ code }`
- `POST /api/events/leave` - Leave an event
  - Body: `{ code }`
- `GET /api/events/:code/matches` - People active in the event (last 5 minutes), ranked by shared interests; also keeps you marked active

### Live updates (Socket.io)

- Emit `registerUser { userId }` → receive `nearbyUpdated` when someone new shares a location within 150m
- Emit `joinEvent { code }` / `leaveEvent { code }` → receive `eventUpdated` when someone joins or leaves

### Connections API

- `POST /api/connections/request` - Send a connection request
  - Body: `{ senderId, receiverId }`

- `POST /api/connections/accept` - Accept a connection request
  - Body: `{ requestId }`

- `POST /api/connections/reject` - Reject a connection request
  - Body: `{ requestId }`
