import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DB_PATH = path.join(__dirname, 'data.json')

// Database structure
const initialData = {
  users: [],
  praises: [],
  contacts: [], // Friend connections
  contactRequests: [], // Pending friend requests
  invitations: [] // Email invitations
}

// Initialize database
async function initDB() {
  try {
    await fs.access(DB_PATH)
  } catch {
    await fs.writeFile(DB_PATH, JSON.stringify(initialData, null, 2))
  }
}

// Read database
async function readDB() {
  try {
    const data = await fs.readFile(DB_PATH, 'utf-8')
    return JSON.parse(data)
  } catch (error) {
    console.error('Error reading database:', error)
    return initialData
  }
}

// Write database
async function writeDB(data) {
  try {
    await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2))
  } catch (error) {
    console.error('Error writing database:', error)
    throw error
  }
}

// User operations
export async function createUser(userData) {
  const db = await readDB()

  // Extract organization from email domain
  const emailDomain = userData.email.split('@')[1]
  const organization = emailDomain ? emailDomain.split('.')[0] : null

  const newUser = {
    id: Date.now().toString(),
    email: userData.email,
    password: userData.password, // Should be hashed before calling (null for OAuth users)
    name: userData.name,
    avatar: userData.avatar || userData.name.split(' ').map(n => n[0]).join('').toUpperCase(),
    oauthProvider: userData.oauthProvider || null,
    oauthId: userData.oauthId || null,
    organization: organization, // Derived from email domain
    emailDomain: emailDomain,
    points: 0,
    visibility: 'global', // global, friends, organization
    createdAt: new Date().toISOString()
  }
  db.users.push(newUser)
  await writeDB(db)
  return newUser
}

export async function getUserByEmail(email) {
  const db = await readDB()
  return db.users.find(u => u.email === email)
}

export async function getUserById(id) {
  const db = await readDB()
  return db.users.find(u => u.id === id)
}

export async function getAllUsers() {
  const db = await readDB()
  return db.users.map(({ password, ...user }) => user) // Remove passwords
}

export async function updateUserPoints(userId, pointsChange) {
  const db = await readDB()
  const userIndex = db.users.findIndex(u => u.id === userId)
  if (userIndex !== -1) {
    db.users[userIndex].points += pointsChange
    await writeDB(db)
    return db.users[userIndex]
  }
  return null
}

export async function updateUserVisibility(userId, visibility) {
  const db = await readDB()
  const userIndex = db.users.findIndex(u => u.id === userId)
  if (userIndex !== -1) {
    // Validate visibility value
    if (!['global', 'friends', 'organization'].includes(visibility)) {
      throw new Error('Invalid visibility value')
    }
    db.users[userIndex].visibility = visibility
    await writeDB(db)
    const { password, ...userWithoutPassword } = db.users[userIndex]
    return userWithoutPassword
  }
  return null
}

// Praise operations
export async function createPraise(praiseData) {
  const db = await readDB()
  const newPraise = {
    id: Date.now().toString(),
    fromUserId: praiseData.fromUserId,
    toUserId: praiseData.toUserId,
    type: praiseData.type,
    message: praiseData.message,
    points: praiseData.points || 10,
    createdAt: new Date().toISOString()
  }
  db.praises.push(newPraise)
  await writeDB(db)

  // Update receiver's points
  await updateUserPoints(praiseData.toUserId, newPraise.points)

  return newPraise
}

export async function getPraisesByUserId(userId) {
  const db = await readDB()
  return db.praises.filter(p => p.toUserId === userId || p.fromUserId === userId)
}

export async function getAllPraises() {
  const db = await readDB()
  return db.praises
}

export async function getRecentActivity(limit = 100) {
  const db = await readDB()

  // Get most recent praises sorted by createdAt
  const recentPraises = db.praises
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, limit)

  // Enrich with user details
  const activities = await Promise.all(
    recentPraises.map(async (praise) => {
      const fromUser = await getUserById(praise.fromUserId)
      const toUser = await getUserById(praise.toUserId)

      return {
        id: praise.id,
        type: praise.type,
        message: praise.message,
        points: praise.points,
        createdAt: praise.createdAt,
        fromUser: fromUser ? {
          id: fromUser.id,
          name: fromUser.name,
          avatar: fromUser.avatar
        } : null,
        toUser: toUser ? {
          id: toUser.id,
          name: toUser.name,
          avatar: toUser.avatar
        } : null
      }
    })
  )

  return activities
}

// OAuth operations
export async function getUserByOAuthId(provider, oauthId) {
  const db = await readDB()
  return db.users.find(u => u.oauthProvider === provider && u.oauthId === oauthId)
}

export async function linkOAuthAccount(userId, provider, oauthId) {
  const db = await readDB()
  const userIndex = db.users.findIndex(u => u.id === userId)
  if (userIndex !== -1) {
    db.users[userIndex].oauthProvider = provider
    db.users[userIndex].oauthId = oauthId
    await writeDB(db)
    return db.users[userIndex]
  }
  return null
}

// Contact/Friend operations
export async function sendContactRequest(fromUserId, toUserId) {
  const db = await readDB()

  // Check if already contacts
  const existingContact = db.contacts.find(c =>
    (c.userId1 === fromUserId && c.userId2 === toUserId) ||
    (c.userId1 === toUserId && c.userId2 === fromUserId)
  )
  if (existingContact) {
    throw new Error('Already contacts')
  }

  // Check if request already exists
  const existingRequest = db.contactRequests.find(r =>
    r.fromUserId === fromUserId && r.toUserId === toUserId
  )
  if (existingRequest) {
    throw new Error('Request already sent')
  }

  const request = {
    id: Date.now().toString(),
    fromUserId,
    toUserId,
    status: 'pending',
    createdAt: new Date().toISOString()
  }
  db.contactRequests.push(request)
  await writeDB(db)
  return request
}

export async function acceptContactRequest(requestId, userId) {
  const db = await readDB()
  const requestIndex = db.contactRequests.findIndex(r => r.id === requestId && r.toUserId === userId)

  if (requestIndex === -1) {
    throw new Error('Request not found')
  }

  const request = db.contactRequests[requestIndex]

  // Create contact relationship
  const contact = {
    id: Date.now().toString(),
    userId1: request.fromUserId,
    userId2: request.toUserId,
    createdAt: new Date().toISOString()
  }
  db.contacts.push(contact)

  // Remove request
  db.contactRequests.splice(requestIndex, 1)

  await writeDB(db)
  return contact
}

export async function rejectContactRequest(requestId, userId) {
  const db = await readDB()
  const requestIndex = db.contactRequests.findIndex(r => r.id === requestId && r.toUserId === userId)

  if (requestIndex === -1) {
    throw new Error('Request not found')
  }

  db.contactRequests.splice(requestIndex, 1)
  await writeDB(db)
  return true
}

export async function getContacts(userId) {
  const db = await readDB()
  const contacts = db.contacts.filter(c => c.userId1 === userId || c.userId2 === userId)

  // Get contact user IDs
  const contactUserIds = contacts.map(c =>
    c.userId1 === userId ? c.userId2 : c.userId1
  )

  // Get user details
  const contactUsers = db.users
    .filter(u => contactUserIds.includes(u.id))
    .map(({ password, ...user }) => user)

  return contactUsers
}

export async function getContactRequests(userId) {
  const db = await readDB()
  const requests = db.contactRequests.filter(r => r.toUserId === userId && r.status === 'pending')

  // Get sender details
  const requestsWithUsers = await Promise.all(
    requests.map(async (r) => {
      const user = await getUserById(r.fromUserId)
      const { password, ...userWithoutPassword } = user
      return { ...r, fromUser: userWithoutPassword }
    })
  )

  return requestsWithUsers
}

export async function areContacts(userId1, userId2) {
  const db = await readDB()
  return db.contacts.some(c =>
    (c.userId1 === userId1 && c.userId2 === userId2) ||
    (c.userId1 === userId2 && c.userId2 === userId1)
  )
}

// Invitation operations
export async function createInvitation(fromUserId, email) {
  const db = await readDB()

  // Check if user already exists
  const existingUser = await getUserByEmail(email)
  if (existingUser) {
    throw new Error('User already exists')
  }

  const invitation = {
    id: Date.now().toString(),
    fromUserId,
    email,
    status: 'pending',
    createdAt: new Date().toISOString()
  }
  db.invitations.push(invitation)
  await writeDB(db)
  return invitation
}

export async function getInvitationsByEmail(email) {
  const db = await readDB()
  return db.invitations.filter(i => i.email === email && i.status === 'pending')
}

export async function acceptInvitation(invitationId) {
  const db = await readDB()
  const invitationIndex = db.invitations.findIndex(i => i.id === invitationId)

  if (invitationIndex === -1) {
    throw new Error('Invitation not found')
  }

  db.invitations[invitationIndex].status = 'accepted'
  await writeDB(db)
  return db.invitations[invitationIndex]
}

// Leaderboard operations with pagination and search
export async function getGlobalLeaderboard(options = {}) {
  const { page = 1, limit = 10, search = '' } = options
  const db = await readDB()

  // First, get all users sorted by points and assign ranks
  let allUsers = db.users
    .filter(u => u.visibility === 'global')
    .map(({ password, ...user }) => user)
    .sort((a, b) => b.points - a.points)
    .map((user, index) => ({ ...user, rank: index + 1 }))

  // Apply search filter after ranking
  let filteredUsers = allUsers
  if (search && search.length > 0) {
    const lowerSearch = search.toLowerCase()
    filteredUsers = allUsers.filter(u => u.name.toLowerCase().includes(lowerSearch))
  }

  const total = filteredUsers.length
  const totalPages = Math.ceil(total / limit)
  const startIndex = (page - 1) * limit
  const endIndex = startIndex + limit
  const paginatedUsers = filteredUsers.slice(startIndex, endIndex)

  return {
    users: paginatedUsers,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages
    }
  }
}

export async function getFriendsLeaderboard(userId, options = {}) {
  const { page = 1, limit = 10, search = '' } = options
  const db = await readDB()
  const contactIds = db.contacts
    .filter(c => c.userId1 === userId || c.userId2 === userId)
    .map(c => c.userId1 === userId ? c.userId2 : c.userId1)

  // First, get all friends sorted by points and assign ranks
  let allUsers = db.users
    .filter(u => contactIds.includes(u.id))
    .map(({ password, ...user }) => user)
    .sort((a, b) => b.points - a.points)
    .map((user, index) => ({ ...user, rank: index + 1 }))

  // Apply search filter after ranking
  let filteredUsers = allUsers
  if (search && search.length > 0) {
    const lowerSearch = search.toLowerCase()
    filteredUsers = allUsers.filter(u => u.name.toLowerCase().includes(lowerSearch))
  }

  const total = filteredUsers.length
  const totalPages = Math.ceil(total / limit)
  const startIndex = (page - 1) * limit
  const endIndex = startIndex + limit
  const paginatedUsers = filteredUsers.slice(startIndex, endIndex)

  return {
    users: paginatedUsers,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages
    }
  }
}

export async function getOrganizationLeaderboard(userId, options = {}) {
  const { page = 1, limit = 10, search = '' } = options
  const db = await readDB()
  const user = await getUserById(userId)

  if (!user || !user.emailDomain) {
    return {
      users: [],
      pagination: { page: 1, limit, total: 0, totalPages: 0, hasMore: false }
    }
  }

  // First, get all org members sorted by points and assign ranks
  let allUsers = db.users
    .filter(u => u.emailDomain === user.emailDomain && u.id !== userId)
    .map(({ password, ...user }) => user)
    .sort((a, b) => b.points - a.points)
    .map((user, index) => ({ ...user, rank: index + 1 }))

  // Apply search filter after ranking
  let filteredUsers = allUsers
  if (search && search.length > 0) {
    const lowerSearch = search.toLowerCase()
    filteredUsers = allUsers.filter(u => u.name.toLowerCase().includes(lowerSearch))
  }

  const total = filteredUsers.length
  const totalPages = Math.ceil(total / limit)
  const startIndex = (page - 1) * limit
  const endIndex = startIndex + limit
  const paginatedUsers = filteredUsers.slice(startIndex, endIndex)

  return {
    users: paginatedUsers,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages
    }
  }
}

export async function searchUsers(query, currentUserId) {
  const db = await readDB()
  const lowerQuery = query.toLowerCase()

  return db.users
    .filter(u =>
      u.id !== currentUserId &&
      (u.name.toLowerCase().includes(lowerQuery) ||
       u.email.toLowerCase().includes(lowerQuery))
    )
    .map(({ password, ...user }) => user)
    .slice(0, 20) // Limit results
}

// Initialize on import
initDB()
