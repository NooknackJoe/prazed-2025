# Prazed - Social Praise Platform

## Overview

Prazed is a Waze-inspired social praise platform where users can recognize and celebrate friends, coworkers, and community members. Users earn points for receiving praise, which is tracked on public leaderboards with different privacy levels.

**Key Concept:** Think Waze's colorful UI meets Venmo's privacy model, applied to a workplace/social recognition system.

## Quick Start Commands

### Development
```bash
# Start backend (from server/ directory)
cd server && npm start

# Start frontend (from root directory)
npm run dev

# Run both concurrently (if needed)
# Terminal 1: cd server && npm start
# Terminal 2: npm run dev
```

### Frontend URLs
- **Development:** http://localhost:5173
- **API Base:** http://localhost:3001

### Build & Deploy
```bash
# Build frontend for production
npm run build

# Preview production build
npm run preview

# Backend runs with: cd server && npm start (no build needed)
```

## Architecture Overview

### Tech Stack
- **Frontend:** React 18 + Vite, CSS with CSS custom properties
- **Backend:** Express.js REST API
- **Authentication:** JWT (7-day expiry) + Passport.js for OAuth
- **Database:** JSON file-based (`server/data.json`) - **development only**
- **Password Hashing:** bcryptjs (10 rounds)

### Database Schema

**Location:** `server/data.json`

```javascript
{
  users: [{
    id: string,
    email: string,
    password: string | null,  // null for OAuth users
    name: string,
    avatar: string,           // user initials
    oauthProvider: 'google' | 'microsoft' | null,
    oauthId: string | null,
    organization: string,     // derived from email domain
    emailDomain: string,
    points: number,
    visibility: 'global' | 'friends' | 'organization',
    createdAt: ISO timestamp
  }],
  praises: [{
    id: string,
    fromUserId: string,
    toUserId: string,
    type: 'help' | 'idea' | 'kindness' | 'work' | 'above-beyond',
    message: string,
    points: number,           // always 10
    createdAt: ISO timestamp
  }],
  contacts: [{                // bidirectional friendships
    id: string,
    userId1: string,
    userId2: string,
    createdAt: ISO timestamp
  }],
  contactRequests: [{         // pending friend requests
    id: string,
    fromUserId: string,
    toUserId: string,
    status: 'pending',
    createdAt: ISO timestamp
  }],
  invitations: [{             // email invitations
    id: string,
    fromUserId: string,
    email: string,
    status: 'pending' | 'accepted',
    createdAt: ISO timestamp
  }]
}
```

**Important:** Organization is automatically derived from email domain (e.g., `user@company.com` → organization: `"company"`).

### Authentication Flow

**Standard Auth (Email/Password):**
1. User registers/logs in via `/api/auth/register` or `/api/auth/login`
2. Server validates credentials, generates JWT token (7-day expiry)
3. Frontend stores token in localStorage
4. All API requests include `Authorization: Bearer <token>` header

**OAuth Flow (Google/Microsoft):**
1. User clicks OAuth button → redirected to `/api/auth/google` or `/api/auth/microsoft`
2. Passport.js handles OAuth handshake
3. Callback route receives OAuth profile
4. Server finds/creates user, generates JWT token
5. Redirects to frontend: `http://localhost:5173?token=<jwt>`
6. Frontend reads token from URL query param, stores in localStorage
7. **Account Linking:** If email already exists, OAuth account is linked to existing user

**Key Files:**
- `server/passport-config.js` - OAuth strategy configuration
- `server/.env` - OAuth client IDs/secrets (see OAUTH_SETUP.md)

### API Architecture

**Middleware Stack:**
```javascript
cors({ credentials: true }) → express.json() → express-session → passport
```

**Auth Middleware:**
- `authenticateToken()` - Verifies JWT from Authorization header
- Extracts user ID/email from token → `req.user`

**Endpoint Groups:**
- `/api/auth/*` - Registration, login, OAuth callbacks
- `/api/users/*` - User CRUD, search, leaderboards
- `/api/praises/*` - Create/get praises
- `/api/contacts/*` - Friend requests, contacts list
- `/api/invitations/*` - Email invitations

### Social Graph & Privacy System

**Three Leaderboard Types:**

1. **Global Leaderboard** (`?type=global`)
   - Shows all users with `visibility: 'global'`
   - Default view for public recognition

2. **Friends Leaderboard** (`?type=friends`)
   - Shows only users in contacts table (bidirectional)
   - Venmo-style privacy: only see friends' activity
   - Query: Filter contacts where `userId1 = currentUser OR userId2 = currentUser`

3. **Organization Leaderboard** (`?type=organization`)
   - Shows users with matching `emailDomain`
   - Excludes current user
   - Automatic workplace leaderboard

**Friend Request Flow:**
1. User A searches for User B → sends contact request
2. Request stored in `contactRequests` table with `status: 'pending'`
3. User B sees request in "Requests" tab (badge notification)
4. Accept → creates `contacts` entry, deletes request
5. Reject → deletes request

**Database Functions (server/db.js):**
- `sendContactRequest(fromUserId, toUserId)` - Validates no duplicate
- `acceptContactRequest(requestId, userId)` - Creates contact, removes request
- `getContacts(userId)` - Returns friend list
- `getFriendsLeaderboard(userId)` - Queries contacts for leaderboard
- `getOrganizationLeaderboard(userId)` - Filters by emailDomain

### Theme System

**Three Theme Variations:**
1. **Vibrant** (`themes/vibrant.css`) - Bold gradients, animations, high energy
2. **Minimal** (`themes/minimal.css`) - Clean, professional, muted colors
3. **Dark** (`themes/dark.css`) - Dark mode with neon glows, premium feel

**Implementation:**
- Uses CSS attribute selectors: `:root[data-theme="vibrant"]`
- Theme stored in localStorage: `localStorage.getItem('theme')`
- Applied via: `document.documentElement.setAttribute('data-theme', theme)`
- Base CSS variables in `src/index.css`, overrides in theme files

**Theme Switching:**
```javascript
// In App.jsx
const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'vibrant')

useEffect(() => {
  document.documentElement.setAttribute('data-theme', theme)
  localStorage.setItem('theme', theme)
}, [theme])
```

### Frontend Architecture

**Single Component App (`src/App.jsx`):**
- All UI logic in one file for simplicity
- State managed with React hooks
- Components: LoginScreen, UserCard, Leaderboard, FindFriends, ContactRequests, ThemeSelector

**API Client (`src/api.js`):**
- Organized by resource: `auth`, `users`, `praises`, `contacts`, `invitations`
- Centralized token management
- Example:
```javascript
export const auth = {
  async login(email, password) {
    const response = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    })
    const data = await response.json()
    if (data.token) localStorage.setItem('token', data.token)
    return data
  }
}
```

**Tab Navigation:**
- Praise (default) - Grid of all users except current user
- Leaderboard - Three filter buttons (Global, Friends, Organization)
- Find Friends - Search + organization suggestions + email invites
- Requests - Pending friend requests with accept/reject buttons
- Badge notifications show request count

**Mobile-First Design:**
- Breakpoints: 768px, 1024px
- Touch-friendly buttons (min 44px height)
- Sticky header with responsive collapse
- Grid → single column on mobile

## Important Technical Decisions

### Why JSON Database?
Originally attempted SQLite with better-sqlite3, but encountered node-gyp compilation errors on arm64 Mac with Node v24.9.0 (C++20 requirement). Switched to JSON file-based storage for development simplicity.

**Production Recommendation:** Migrate to PostgreSQL or MongoDB before deploying. JSON database is NOT suitable for production due to:
- No concurrent write protection
- File I/O bottleneck
- No transaction support
- Race conditions on simultaneous writes

### Organization Detection
Organization is automatically derived from email domain:
```javascript
// In server/db.js createUser()
const emailDomain = userData.email.split('@')[1]
const organization = emailDomain ? emailDomain.split('.')[0] : null
```
Example: `john@acmecorp.com` → organization: `"acmecorp"`

This allows automatic workplace leaderboards without manual org setup.

### OAuth Token Passing
OAuth callbacks can't directly pass data to frontend JavaScript. Solution:
1. OAuth callback generates JWT token
2. Redirects to: `http://localhost:5173?token=<jwt>`
3. Frontend reads token from URL query param
4. Stores in localStorage and removes from URL

**Code (server/index.js):**
```javascript
app.get('/api/auth/google/callback',
  passport.authenticate('google', { session: false }),
  (req, res) => {
    const token = jwt.sign({ id: req.user.id, email: req.user.email },
                            process.env.JWT_SECRET,
                            { expiresIn: '7d' })
    res.redirect(`${process.env.CLIENT_URL}?token=${token}`)
  }
)
```

### Friend Request System
Implemented as separate table (`contactRequests`) rather than status field on contacts because:
- Clean separation of pending vs. accepted relationships
- Easy queries for "my pending requests"
- Simple deletion on accept/reject
- No null/orphaned contact records

Contacts table is bidirectional: query checks `userId1 = X OR userId2 = X`

## Environment Configuration

**Backend (`server/.env`):**
```bash
PORT=3001
JWT_SECRET=prazed_super_secret_key_change_in_production
SESSION_SECRET=prazed_session_secret_change_in_production
CLIENT_URL=http://localhost:5173

# OAuth Credentials (see OAUTH_SETUP.md)
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
MICROSOFT_CLIENT_ID=your_microsoft_client_id_here
MICROSOFT_CLIENT_SECRET=your_microsoft_client_secret_here
```

**Frontend (`.env`):**
```bash
VITE_API_URL=http://localhost:3001
```

**OAuth Setup:**
See `OAUTH_SETUP.md` for detailed instructions on configuring Google Cloud Console and Azure Portal.

## Common Workflows

### Adding a New Praise Type
1. Update `server/db.js` - Add to type validation (if enforced)
2. Update `src/App.jsx` - Add button in praise UI
3. No database migration needed (stored as string)

### Adding a New Theme
1. Create `src/themes/new-theme.css`
2. Use `:root[data-theme="new-theme"]` selectors
3. Override CSS variables from `src/index.css`
4. Add theme option to ThemeSelector component in `src/App.jsx`

### Debugging Authentication Issues
1. Check browser localStorage for token: `localStorage.getItem('token')`
2. Decode JWT at jwt.io to verify expiry/payload
3. Check backend logs for "Invalid or expired token"
4. Verify `Authorization: Bearer <token>` header in Network tab
5. For OAuth: Check redirect URL in browser, verify token in query param

### Testing Leaderboards
1. Create multiple users with different email domains
2. Send friend requests between users
3. Switch leaderboard filters to test:
   - Global: Should show all users
   - Friends: Only accepted contacts
   - Organization: Only matching emailDomain

## File Reference

### Critical Files
- **`src/App.jsx`** - Main application, all UI components
- **`src/api.js`** - API client, resource-based organization
- **`server/index.js`** - Express server, all routes
- **`server/db.js`** - Database operations, leaderboard queries
- **`server/passport-config.js`** - OAuth strategies

### Configuration Files
- **`server/.env`** - Backend config, OAuth credentials
- **`OAUTH_SETUP.md`** - Step-by-step OAuth setup guide
- **`package.json`** - Frontend dependencies
- **`server/package.json`** - Backend dependencies

### Styling
- **`src/index.css`** - Global styles, CSS variables (base theme)
- **`src/App.css`** - Component-specific styles
- **`src/themes/vibrant.css`** - Vibrant theme overrides
- **`src/themes/minimal.css`** - Minimal theme overrides
- **`src/themes/dark.css`** - Dark theme overrides

## Known Limitations

1. **JSON Database:** Not production-ready, no concurrent write protection
2. **Email Invitations:** Backend creates records but doesn't send actual emails
3. **No Real-Time Updates:** Users must refresh to see new praises/requests
4. **OAuth Credentials:** Require manual setup per environment
5. **No Input Validation:** Frontend/backend lack comprehensive validation
6. **No Rate Limiting:** API endpoints are unprotected from abuse
7. **Session Storage:** JWT in localStorage (vulnerable to XSS)

## Future Migration Path

**Database Migration (Priority 1):**
1. Install PostgreSQL/MongoDB client
2. Create migration script from `server/data.json`
3. Update `server/db.js` to use database client
4. Keep same function signatures for minimal code changes

**Real-Time Features:**
1. Add Socket.io for live updates
2. Emit events on praise creation, friend requests
3. Update UI without refresh

**Email System:**
1. Integrate SendGrid/Mailgun
2. Update `createInvitation()` to send actual emails
3. Add email templates for invitations, notifications

## Tips for New Developers

1. **Start Backend First:** `cd server && npm start` before frontend
2. **Check Both Terminals:** Backend errors often silent in frontend
3. **Use Browser DevTools:** Network tab shows API responses, Console shows token
4. **OAuth Testing:** Use incognito mode to test fresh login flows
5. **Database Reset:** Delete `server/data.json` to reset all data
6. **Theme Testing:** Use ThemeSelector in header to preview all themes
7. **Mobile Testing:** Use browser responsive mode (Cmd+Opt+I → Toggle Device Toolbar)

## Support & Documentation

- **OAuth Setup:** See `OAUTH_SETUP.md`
- **API Endpoints:** See `README.md` API section
- **Database Schema:** See `server/db.js` lines 9-16
- **Theme System:** See `src/themes/*.css` for examples
