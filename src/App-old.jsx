import { useState, useEffect } from 'react'
import './App.css'
import { auth, users as usersAPI, praises as praisesAPI, contacts as contactsAPI, invitations as invitationsAPI } from './api'

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [currentUser, setCurrentUser] = useState(null)
  const [activeTab, setActiveTab] = useState('praise')
  const [leaderboardType, setLeaderboardType] = useState('global')
  const [searchQuery, setSearchQuery] = useState('')
  const [users, setUsers] = useState([])
  const [leaderboard, setLeaderboard] = useState([])
  const [contactRequests, setContactRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Check if user is already logged in
  useEffect(() => {
    async function checkAuth() {
      if (auth.isAuthenticated()) {
        try {
          const user = await auth.getCurrentUser()
          setCurrentUser(user)
          setIsLoggedIn(true)
          await loadUsers()
          await loadLeaderboard()
        } catch (err) {
          console.error('Auth check failed:', err)
          auth.logout()
        }
      }
      setLoading(false)
    }
    checkAuth()
  }, [])

  const loadUsers = async () => {
    try {
      const data = await usersAPI.getAll()
      setUsers(data)
    } catch (err) {
      console.error('Failed to load users:', err)
      setError('Failed to load users')
    }
  }

  const loadLeaderboard = async () => {
    try {
      const data = await usersAPI.getLeaderboard()
      setLeaderboard(data)
    } catch (err) {
      console.error('Failed to load leaderboard:', err)
    }
  }

  const handlePraise = async (userId, praiseType) => {
    try {
      await praisesAPI.create(userId, praiseType)

      // Reload users and leaderboard to get updated points
      await loadUsers()
      await loadLeaderboard()

      // Update current user points
      const updatedUser = await auth.getCurrentUser()
      setCurrentUser(updatedUser)

      const user = users.find(u => u.id === userId)
      alert(`Praised ${user.name} for ${praiseType}! +10 points`)
    } catch (err) {
      console.error('Failed to create praise:', err)
      alert('Failed to send praise. Please try again.')
    }
  }

  const handleLogout = () => {
    auth.logout()
    setIsLoggedIn(false)
    setCurrentUser(null)
    setUsers([])
    setLeaderboard([])
  }

  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (loading) {
    return (
      <div className="app">
        <div className="login-screen">
          <h1>🎉 Prazed</h1>
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  if (!isLoggedIn) {
    return <LoginScreen onLogin={async (user) => {
      setCurrentUser(user)
      setIsLoggedIn(true)
      await loadUsers()
      await loadLeaderboard()
    }} />
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <div className="logo">🎉 Prazed</div>
          <div className="header-actions">
            <div className="user-info">
              <span>{currentUser.name}</span>
              <span className="points-badge">⭐ {currentUser.points} pts</span>
            </div>
            <button
              onClick={handleLogout}
              style={{
                background: 'transparent',
                color: 'var(--text-gray)',
                boxShadow: 'none',
                padding: '0.5rem 1rem'
              }}
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="container">
        <div className="tabs">
          <button
            className={`tab ${activeTab === 'praise' ? 'active' : ''}`}
            onClick={() => setActiveTab('praise')}
          >
            👏 Praise Someone
          </button>
          <button
            className={`tab ${activeTab === 'leaderboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('leaderboard')}
          >
            🏆 Leaderboard
          </button>
        </div>

        {activeTab === 'praise' && (
          <>
            <div className="search-bar">
              <input
                type="text"
                className="search-input"
                placeholder="🔍 Search for people to praise..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {error && <p style={{ color: 'var(--accent-pink)' }}>{error}</p>}

            <div className="user-grid">
              {filteredUsers.length > 0 ? (
                filteredUsers.map(user => (
                  <UserCard key={user.id} user={user} onPraise={handlePraise} />
                ))
              ) : (
                <p>No users found. Try a different search or ask others to join Prazed!</p>
              )}
            </div>
          </>
        )}

        {activeTab === 'leaderboard' && (
          <Leaderboard users={leaderboard} />
        )}
      </div>
    </div>
  )
}

function LoginScreen({ onLogin }) {
  const [isRegistering, setIsRegistering] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  // Check for OAuth token in URL on mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const token = urlParams.get('token')
    const error = urlParams.get('error')

    if (token) {
      // Store token and fetch user
      localStorage.setItem('token', token)
      auth.getCurrentUser()
        .then(user => {
          onLogin(user)
          // Clean up URL
          window.history.replaceState({}, document.title, window.location.pathname)
        })
        .catch(err => {
          console.error('Failed to get user after OAuth:', err)
          setError('Authentication failed. Please try again.')
        })
    } else if (error) {
      setError('Authentication failed. Please try again.')
      window.history.replaceState({}, document.title, window.location.pathname)
    }
  }, [onLogin])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      let result
      if (isRegistering) {
        result = await auth.register(email, password, name)
      } else {
        result = await auth.login(email, password)
      }
      onLogin(result.user)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleOAuthLogin = (provider) => {
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'
    window.location.href = `${API_URL}/api/auth/${provider}`
  }

  return (
    <div className="app">
      <div className="login-screen">
        <h1>🎉 Prazed</h1>
        <p>Spread positivity and praise your friends, coworkers, and community</p>

        {/* OAuth Buttons */}
        <div style={{ width: '100%', maxWidth: '400px', marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <button
            onClick={() => handleOAuthLogin('google')}
            className="oauth-button google"
            style={{
              background: 'white',
              color: '#1D1D1F',
              border: '2px solid var(--bg-light)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.75rem',
              padding: '0.75rem 1.5rem',
              fontSize: '1rem'
            }}
          >
            <svg width="20" height="20" viewBox="0 0 48 48">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            </svg>
            Continue with Google
          </button>

          <button
            onClick={() => handleOAuthLogin('microsoft')}
            className="oauth-button microsoft"
            style={{
              background: 'white',
              color: '#1D1D1F',
              border: '2px solid var(--bg-light)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.75rem',
              padding: '0.75rem 1.5rem',
              fontSize: '1rem'
            }}
          >
            <svg width="20" height="20" viewBox="0 0 48 48">
              <path fill="#f35325" d="M0 0h23v23H0z"/>
              <path fill="#81bc06" d="M25 0h23v23H25z"/>
              <path fill="#05a6f0" d="M0 25h23v23H0z"/>
              <path fill="#ffba08" d="M25 25h23v23H25z"/>
            </svg>
            Continue with Microsoft
          </button>
        </div>

        <div style={{
          width: '100%',
          maxWidth: '400px',
          margin: '1.5rem 0',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem'
        }}>
          <div style={{ flex: 1, height: '1px', background: 'var(--bg-light)' }}></div>
          <span style={{ color: 'var(--text-gray)', fontSize: '0.875rem' }}>or</span>
          <div style={{ flex: 1, height: '1px', background: 'var(--bg-light)' }}></div>
        </div>

        <form onSubmit={handleSubmit} style={{ width: '100%', maxWidth: '400px' }}>
          {isRegistering && (
            <input
              type="text"
              className="search-input"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              style={{ marginBottom: '1rem' }}
            />
          )}

          <input
            type="email"
            className="search-input"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ marginBottom: '1rem' }}
          />

          <input
            type="password"
            className="search-input"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            style={{ marginBottom: '1rem' }}
          />

          {error && (
            <p style={{ color: 'var(--accent-pink)', marginBottom: '1rem' }}>{error}</p>
          )}

          <button
            type="submit"
            className="login-button"
            disabled={loading}
          >
            {loading ? 'Please wait...' : isRegistering ? 'Create Account' : 'Login'}
          </button>
        </form>

        <button
          onClick={() => {
            setIsRegistering(!isRegistering)
            setError(null)
          }}
          style={{
            background: 'transparent',
            color: 'var(--primary-blue)',
            boxShadow: 'none',
            marginTop: '1rem'
          }}
        >
          {isRegistering ? 'Already have an account? Login' : "Don't have an account? Register"}
        </button>
      </div>
    </div>
  )
}

function UserCard({ user, onPraise }) {
  const [showPraiseOptions, setShowPraiseOptions] = useState(false)

  const praiseOptions = [
    { emoji: '🤝', label: 'Helped me out', type: 'help' },
    { emoji: '💡', label: 'Great idea', type: 'idea' },
    { emoji: '❤️', label: 'Act of kindness', type: 'kindness' },
    { emoji: '🎯', label: 'Excellent work', type: 'work' },
    { emoji: '🌟', label: 'Going above & beyond', type: 'extra' },
  ]

  return (
    <div className="user-card">
      <div className="user-header">
        <div className="user-avatar">{user.avatar}</div>
        <div className="user-details">
          <div className="user-name">{user.name}</div>
          <div className="user-points">⭐ {user.points} points</div>
        </div>
      </div>

      {!showPraiseOptions ? (
        <button
          className="praise-button"
          onClick={() => setShowPraiseOptions(true)}
        >
          👏 Praze {user.name.split(' ')[0]}
        </button>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {praiseOptions.map(option => (
            <button
              key={option.type}
              className="praise-button"
              style={{ fontSize: '0.875rem', padding: '0.5rem 1rem' }}
              onClick={() => {
                onPraise(user.id, option.label)
                setShowPraiseOptions(false)
              }}
            >
              {option.emoji} {option.label}
            </button>
          ))}
          <button
            onClick={() => setShowPraiseOptions(false)}
            style={{
              background: 'var(--bg-light)',
              color: 'var(--text-gray)',
              fontSize: '0.875rem',
              padding: '0.5rem 1rem'
            }}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  )
}

function Leaderboard({ users }) {
  return (
    <div className="leaderboard">
      <h2>🏆 Top Prazed Users</h2>
      <div className="leaderboard-list">
        {users.length > 0 ? (
          users.map((user, index) => (
            <div key={user.id} className="leaderboard-item">
              <div className={`leaderboard-rank ${
                index === 0 ? 'top-1' :
                index === 1 ? 'top-2' :
                index === 2 ? 'top-3' : ''
              }`}>
                {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`}
              </div>
              <div className="leaderboard-avatar">{user.avatar}</div>
              <div className="leaderboard-info">
                <div className="leaderboard-name">{user.name}</div>
                <div className="leaderboard-stats">Most praised this month</div>
              </div>
              <div className="leaderboard-points">⭐ {user.points}</div>
            </div>
          ))
        ) : (
          <p>No users yet. Be the first to get praised!</p>
        )}
      </div>
    </div>
  )
}

export default App
