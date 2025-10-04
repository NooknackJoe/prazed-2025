import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import session from 'express-session'
import passport from './passport-config.js'
import * as db from './db.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}))
app.use(express.json())
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}))
app.use(passport.initialize())
app.use(passport.session())

// Auth middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization']
  const token = authHeader && authHeader.split(' ')[1]

  if (!token) {
    return res.status(401).json({ error: 'Access token required' })
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' })
    }
    req.user = user
    next()
  })
}

// ===== AUTH ENDPOINTS =====

// Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, name } = req.body

    // Validation
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' })
    }

    // Check if user exists
    const existingUser = await db.getUserByEmail(email)
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Create user
    const user = await db.createUser({
      email,
      password: hashedPassword,
      name
    })

    // Generate token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )

    // Return user without password
    const { password: _, ...userWithoutPassword } = user
    res.status(201).json({ user: userWithoutPassword, token })
  } catch (error) {
    console.error('Register error:', error)
    res.status(500).json({ error: 'Server error' })
  }
})

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body

    // Validation
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' })
    }

    // Find user
    const user = await db.getUserByEmail(email)
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    // Check password
    const validPassword = await bcrypt.compare(password, user.password)
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    // Generate token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )

    // Return user without password
    const { password: _, ...userWithoutPassword } = user
    res.json({ user: userWithoutPassword, token })
  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({ error: 'Server error' })
  }
})

// Get current user
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const user = await db.getUserById(req.user.id)
    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }
    const { password, ...userWithoutPassword } = user
    res.json(userWithoutPassword)
  } catch (error) {
    console.error('Get user error:', error)
    res.status(500).json({ error: 'Server error' })
  }
})

// ===== OAUTH ENDPOINTS =====

// Google OAuth
app.get('/api/auth/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
)

app.get('/api/auth/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: `${process.env.CLIENT_URL}?error=auth_failed` }),
  (req, res) => {
    // Generate JWT token
    const token = jwt.sign(
      { id: req.user.id, email: req.user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )
    // Redirect to frontend with token
    res.redirect(`${process.env.CLIENT_URL}?token=${token}`)
  }
)

// Microsoft OAuth
app.get('/api/auth/microsoft',
  passport.authenticate('microsoft', { scope: ['user.read'] })
)

app.get('/api/auth/microsoft/callback',
  passport.authenticate('microsoft', { session: false, failureRedirect: `${process.env.CLIENT_URL}?error=auth_failed` }),
  (req, res) => {
    // Generate JWT token
    const token = jwt.sign(
      { id: req.user.id, email: req.user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )
    // Redirect to frontend with token
    res.redirect(`${process.env.CLIENT_URL}?token=${token}`)
  }
)

// ===== USER ENDPOINTS =====

// Get all users
app.get('/api/users', authenticateToken, async (req, res) => {
  try {
    const users = await db.getAllUsers()
    // Don't return current user in the list
    const filteredUsers = users.filter(u => u.id !== req.user.id)
    res.json(filteredUsers)
  } catch (error) {
    console.error('Get users error:', error)
    res.status(500).json({ error: 'Server error' })
  }
})

// Get user by ID
app.get('/api/users/:id', authenticateToken, async (req, res) => {
  try {
    const user = await db.getUserById(req.params.id)
    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }
    const { password, ...userWithoutPassword } = user
    res.json(userWithoutPassword)
  } catch (error) {
    console.error('Get user error:', error)
    res.status(500).json({ error: 'Server error' })
  }
})

// Get leaderboard (with type filter, pagination, and search)
app.get('/api/users/leaderboard/top', authenticateToken, async (req, res) => {
  try {
    const type = req.query.type || 'global' // global, friends, organization
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 10
    const search = req.query.search || ''

    const options = { page, limit, search }
    let result = {}

    if (type === 'global') {
      result = await db.getGlobalLeaderboard(options)
    } else if (type === 'friends') {
      result = await db.getFriendsLeaderboard(req.user.id, options)
    } else if (type === 'organization') {
      result = await db.getOrganizationLeaderboard(req.user.id, options)
    }

    res.json(result)
  } catch (error) {
    console.error('Get leaderboard error:', error)
    res.status(500).json({ error: 'Server error' })
  }
})

// Search users
app.get('/api/users/search', authenticateToken, async (req, res) => {
  try {
    const query = req.query.q
    if (!query || query.length < 2) {
      return res.status(400).json({ error: 'Query must be at least 2 characters' })
    }

    const users = await db.searchUsers(query, req.user.id)
    res.json(users)
  } catch (error) {
    console.error('Search users error:', error)
    res.status(500).json({ error: 'Server error' })
  }
})

// Update user visibility
app.patch('/api/users/visibility', authenticateToken, async (req, res) => {
  try {
    const { visibility } = req.body

    if (!visibility) {
      return res.status(400).json({ error: 'Visibility is required' })
    }

    const updatedUser = await db.updateUserVisibility(req.user.id, visibility)

    if (!updatedUser) {
      return res.status(404).json({ error: 'User not found' })
    }

    res.json(updatedUser)
  } catch (error) {
    console.error('Update visibility error:', error)
    if (error.message === 'Invalid visibility value') {
      return res.status(400).json({ error: error.message })
    }
    res.status(500).json({ error: 'Server error' })
  }
})

// ===== PRAISE ENDPOINTS =====

// Create praise
app.post('/api/praises', authenticateToken, async (req, res) => {
  try {
    const { toUserId, type, message } = req.body

    // Validation
    if (!toUserId || !type) {
      return res.status(400).json({ error: 'toUserId and type are required' })
    }

    // Check if target user exists
    const targetUser = await db.getUserById(toUserId)
    if (!targetUser) {
      return res.status(404).json({ error: 'Target user not found' })
    }

    // Can't praise yourself
    if (toUserId === req.user.id) {
      return res.status(400).json({ error: 'Cannot praise yourself' })
    }

    // Create praise
    const praise = await db.createPraise({
      fromUserId: req.user.id,
      toUserId,
      type,
      message: message || '',
      points: 10
    })

    res.status(201).json(praise)
  } catch (error) {
    console.error('Create praise error:', error)
    res.status(500).json({ error: 'Server error' })
  }
})

// Get all praises
app.get('/api/praises', authenticateToken, async (req, res) => {
  try {
    const praises = await db.getAllPraises()
    res.json(praises)
  } catch (error) {
    console.error('Get praises error:', error)
    res.status(500).json({ error: 'Server error' })
  }
})

// Get praises for a user
app.get('/api/praises/user/:userId', authenticateToken, async (req, res) => {
  try {
    const praises = await db.getPraisesByUserId(req.params.userId)
    res.json(praises)
  } catch (error) {
    console.error('Get user praises error:', error)
    res.status(500).json({ error: 'Server error' })
  }
})

// Get recent activity feed
app.get('/api/praises/recent', authenticateToken, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100
    const activities = await db.getRecentActivity(limit)
    res.json(activities)
  } catch (error) {
    console.error('Get recent activity error:', error)
    res.status(500).json({ error: 'Server error' })
  }
})

// ===== CONTACT/FRIEND ENDPOINTS =====

// Send contact request
app.post('/api/contacts/request', authenticateToken, async (req, res) => {
  try {
    const { toUserId } = req.body

    if (!toUserId) {
      return res.status(400).json({ error: 'toUserId is required' })
    }

    const request = await db.sendContactRequest(req.user.id, toUserId)
    res.status(201).json(request)
  } catch (error) {
    console.error('Send contact request error:', error)
    res.status(400).json({ error: error.message })
  }
})

// Get contact requests (pending requests to current user)
app.get('/api/contacts/requests', authenticateToken, async (req, res) => {
  try {
    const requests = await db.getContactRequests(req.user.id)
    res.json(requests)
  } catch (error) {
    console.error('Get contact requests error:', error)
    res.status(500).json({ error: 'Server error' })
  }
})

// Accept contact request
app.post('/api/contacts/accept/:requestId', authenticateToken, async (req, res) => {
  try {
    const contact = await db.acceptContactRequest(req.params.requestId, req.user.id)
    res.json(contact)
  } catch (error) {
    console.error('Accept contact request error:', error)
    res.status(400).json({ error: error.message })
  }
})

// Reject contact request
app.post('/api/contacts/reject/:requestId', authenticateToken, async (req, res) => {
  try {
    await db.rejectContactRequest(req.params.requestId, req.user.id)
    res.json({ success: true })
  } catch (error) {
    console.error('Reject contact request error:', error)
    res.status(400).json({ error: error.message })
  }
})

// Get contacts
app.get('/api/contacts', authenticateToken, async (req, res) => {
  try {
    const contacts = await db.getContacts(req.user.id)
    res.json(contacts)
  } catch (error) {
    console.error('Get contacts error:', error)
    res.status(500).json({ error: 'Server error' })
  }
})

// Check if users are contacts
app.get('/api/contacts/check/:userId', authenticateToken, async (req, res) => {
  try {
    const areContacts = await db.areContacts(req.user.id, req.params.userId)
    res.json({ areContacts })
  } catch (error) {
    console.error('Check contacts error:', error)
    res.status(500).json({ error: 'Server error' })
  }
})

// ===== INVITATION ENDPOINTS =====

// Send invitation
app.post('/api/invitations', authenticateToken, async (req, res) => {
  try {
    const { email } = req.body

    if (!email) {
      return res.status(400).json({ error: 'Email is required' })
    }

    const invitation = await db.createInvitation(req.user.id, email)
    res.status(201).json(invitation)
  } catch (error) {
    console.error('Send invitation error:', error)
    res.status(400).json({ error: error.message })
  }
})

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Prazed API is running' })
})

// Start server
app.listen(PORT, () => {
  console.log(`🎉 Prazed API server running on http://localhost:${PORT}`)
})
