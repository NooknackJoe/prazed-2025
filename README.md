# 🎉 Prazed - Spread the Praise

A social praise platform with Waze-inspired design that lets you recognize and celebrate your friends, coworkers, and community members.

## Features

- 🔐 **User Authentication** - Register and login with email/password OR OAuth (Google, Microsoft)
- 👏 **Praise System** - Give praise for various actions (Help, Ideas, Kindness, Work, Going Above & Beyond)
- ⭐ **Points System** - Each praise awards 10 points
- 🏆 **Leaderboard** - See who's been praised the most
- 🔍 **User Search** - Find people to praise quickly
- 📱 **Mobile Responsive** - Works beautifully on all devices
- 🎨 **Waze-inspired Design** - Colorful, friendly, and easy to use

## Tech Stack

**Frontend:**
- React 18
- Vite
- Modern CSS with custom properties

**Backend:**
- Node.js + Express
- JWT authentication
- bcryptjs for password hashing
- JSON file-based database (easily upgradeable to SQL/NoSQL)

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm

### Installation

1. **Install frontend dependencies:**
```bash
npm install
```

2. **Install backend dependencies:**
```bash
cd server
npm install
```

### Running the Application

1. **Start the backend server:**
```bash
cd server
npm start
```
The API will run on http://localhost:3001

2. **Start the frontend (in a new terminal):**
```bash
npm run dev
```
The app will run on http://localhost:5173

3. **Open your browser** and navigate to http://localhost:5173

### First Time Setup

**Option 1: OAuth (Recommended)**
1. Follow the [OAuth Setup Guide](OAUTH_SETUP.md) to configure Google and/or Microsoft OAuth
2. Click "Continue with Google" or "Continue with Microsoft" on the login page
3. Authorize the app and you're in!

**Option 2: Email/Password**
1. Click "Don't have an account? Register"
2. Create your account with name, email, and password
3. Start praising others!

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (requires auth)
- `GET /api/auth/google` - Initiate Google OAuth flow
- `GET /api/auth/google/callback` - Google OAuth callback
- `GET /api/auth/microsoft` - Initiate Microsoft OAuth flow
- `GET /api/auth/microsoft/callback` - Microsoft OAuth callback

### Users
- `GET /api/users` - Get all users (requires auth)
- `GET /api/users/:id` - Get user by ID (requires auth)
- `GET /api/users/leaderboard/top` - Get leaderboard (requires auth)

### Praises
- `POST /api/praises` - Create praise (requires auth)
- `GET /api/praises` - Get all praises (requires auth)
- `GET /api/praises/user/:userId` - Get user's praises (requires auth)

## Project Structure

```
my-web-app/
├── src/
│   ├── App.jsx          # Main React component
│   ├── App.css          # Prazed styles
│   ├── api.js           # API client
│   ├── index.css        # Global styles & theme
│   └── main.jsx         # React entry point
├── server/
│   ├── index.js         # Express server
│   ├── db.js            # Database operations
│   ├── .env             # Environment variables
│   └── package.json     # Backend dependencies
├── public/
│   └── manifest.json    # PWA manifest
└── README.md
```

## Environment Variables

**Frontend (.env):**
```
VITE_API_URL=http://localhost:3001
```

**Backend (server/.env):**
```
PORT=3001
JWT_SECRET=your_secret_key_here
NODE_ENV=development
```

## Future Enhancements

- Real-time notifications
- Praise history/feed
- User profiles
- Teams/Groups
- Custom praise badges
- Social sharing
- Mobile app (React Native)
- Database upgrade (PostgreSQL/MongoDB)

## License

ISC
