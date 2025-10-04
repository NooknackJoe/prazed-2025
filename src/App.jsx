import { useState, useEffect } from 'react'
import './App.css'
import './themes/vibrant.css'
import './themes/minimal.css'
import './themes/dark.css'
import { auth, users as usersAPI, praises as praisesAPI, contacts as contactsAPI, invitations as invitationsAPI } from './api'

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [currentUser, setCurrentUser] = useState(null)
  const [activeTab, setActiveTab] = useState('praise')
  const [leaderboardType, setLeaderboardType] = useState('global')
  const [searchQuery, setSearchQuery] = useState('')
  const [users, setUsers] = useState([])
  const [leaderboard, setLeaderboard] = useState([])
  const [leaderboardPagination, setLeaderboardPagination] = useState(null)
  const [leaderboardPage, setLeaderboardPage] = useState(1)
  const [leaderboardSearch, setLeaderboardSearch] = useState('')
  const [contactRequests, setContactRequests] = useState([])
  const [recentActivity, setRecentActivity] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'vibrant')
  const [toast, setToast] = useState(null)

  // Show toast notification
  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000) // Auto-dismiss after 3 seconds
  }

  // Apply theme on mount and when theme changes
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
  }, [theme])

  // Check if user is already logged in
  useEffect(() => {
    async function checkAuth() {
      if (auth.isAuthenticated()) {
        try {
          const user = await auth.getCurrentUser()
          setCurrentUser(user)
          setIsLoggedIn(true)
          await loadUsers()
          await loadLeaderboard('global')
          await loadContactRequests()
          await loadRecentActivity()
        } catch (err) {
          console.error('Auth check failed:', err)
          auth.logout()
        }
      }
      setLoading(false)
    }
    checkAuth()
  }, [])

  // Auto-refresh leaderboard and activity when viewing those tabs
  useEffect(() => {
    if (!isLoggedIn) return

    let intervalId

    if (activeTab === 'leaderboard') {
      // Refresh leaderboard every 10 seconds
      console.log('Setting up leaderboard auto-refresh...')
      intervalId = setInterval(() => {
        console.log('Auto-refreshing leaderboard...')
        loadLeaderboard(leaderboardType, leaderboardPage, leaderboardSearch)
      }, 10000)
    } else if (activeTab === 'activity') {
      // Refresh activity feed every 10 seconds
      console.log('Setting up activity auto-refresh...')
      intervalId = setInterval(() => {
        console.log('Auto-refreshing activity...')
        loadRecentActivity()
      }, 10000)
    } else if (activeTab === 'praise') {
      // Refresh users list every 10 seconds when on praise tab
      console.log('Setting up users auto-refresh...')
      intervalId = setInterval(() => {
        console.log('Auto-refreshing users...')
        loadUsers()
      }, 10000)
    }

    return () => {
      if (intervalId) {
        console.log('Clearing auto-refresh interval')
        clearInterval(intervalId)
      }
    }
  }, [activeTab, isLoggedIn, leaderboardType, leaderboardPage, leaderboardSearch])

  const loadUsers = async () => {
    try {
      const data = await usersAPI.getAll()
      setUsers(data)
    } catch (err) {
      console.error('Failed to load users:', err)
      setError('Failed to load users')
    }
  }

  const loadLeaderboard = async (type, page = 1, search = '') => {
    try {
      const data = await usersAPI.getLeaderboard(type, page, 10, search)
      setLeaderboard(data.users)
      setLeaderboardPagination(data.pagination)
    } catch (err) {
      console.error('Failed to load leaderboard:', err)
    }
  }

  const loadContactRequests = async () => {
    try {
      const requests = await contactsAPI.getRequests()
      setContactRequests(requests)
    } catch (err) {
      console.error('Failed to load contact requests:', err)
    }
  }

  const loadRecentActivity = async () => {
    try {
      const activities = await praisesAPI.getRecent(100)
      setRecentActivity(activities)
    } catch (err) {
      console.error('Failed to load recent activity:', err)
    }
  }

  const handlePraise = async (userId, praiseType) => {
    try {
      const user = users.find(u => u.id === userId)
      await praisesAPI.create(userId, praiseType)

      // Reload users, leaderboard, and activity to get updated points
      await loadUsers()
      await loadLeaderboard(leaderboardType)
      await loadRecentActivity()

      // Update current user points
      const updatedUser = await auth.getCurrentUser()
      setCurrentUser(updatedUser)

      showToast(`✨ Praised ${user.name}! +10 points`, 'success')
    } catch (err) {
      console.error('Failed to create praise:', err)
      showToast('Failed to send praise. Please try again.', 'error')
    }
  }

  const handleLogout = () => {
    auth.logout()
    setIsLoggedIn(false)
    setCurrentUser(null)
    setUsers([])
    setLeaderboard([])
  }

  const handleLeaderboardTypeChange = (type) => {
    setLeaderboardType(type)
    setLeaderboardPage(1)
    setLeaderboardSearch('')
    loadLeaderboard(type, 1, '')
  }

  const handleLeaderboardPageChange = (newPage) => {
    setLeaderboardPage(newPage)
    loadLeaderboard(leaderboardType, newPage, leaderboardSearch)
  }

  const handleLeaderboardSearch = (search) => {
    setLeaderboardSearch(search)
    setLeaderboardPage(1)
    loadLeaderboard(leaderboardType, 1, search)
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
      await loadLeaderboard('global')
      await loadContactRequests()
    }} />
  }

  return (
    <div className="app">
      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.message}
        </div>
      )}
      <header className="header">
        <div className="header-content">
          <div
            className="logo"
            onClick={() => {
              setActiveTab('praise')
              setSearchQuery('')
              loadUsers()
              loadLeaderboard('global')
              loadContactRequests()
              loadRecentActivity()
            }}
            style={{ cursor: 'pointer' }}
          >
            🎉 Prazed
          </div>
          <div className="header-actions">
            <ThemeSelector currentTheme={theme} onThemeChange={setTheme} />
            {contactRequests.length > 0 && (
              <div className="notification-badge">
                {contactRequests.length}
              </div>
            )}
            <div className="user-info">
              <span>{currentUser.name}</span>
              <span className="points-badge">⭐ {currentUser.points} pts</span>
              {currentUser.organization && (
                <span className="org-badge">🏢 {currentUser.organization}</span>
              )}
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
          <button
            className={`tab ${activeTab === 'activity' ? 'active' : ''}`}
            onClick={() => setActiveTab('activity')}
          >
            📰 Recent Activity
          </button>
          <button
            className={`tab ${activeTab === 'find-friends' ? 'active' : ''}`}
            onClick={() => setActiveTab('find-friends')}
          >
            👥 Find Friends
          </button>
          {contactRequests.length > 0 && (
            <button
              className={`tab ${activeTab === 'requests' ? 'active' : ''}`}
              onClick={() => setActiveTab('requests')}
              style={{ position: 'relative' }}
            >
              📬 Requests
              <span className="tab-badge">{contactRequests.length}</span>
            </button>
          )}
          <button
            className={`tab ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            ⚙️ Settings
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
          <Leaderboard
            users={leaderboard}
            currentType={leaderboardType}
            onTypeChange={handleLeaderboardTypeChange}
            currentUser={currentUser}
            pagination={leaderboardPagination}
            currentPage={leaderboardPage}
            onPageChange={handleLeaderboardPageChange}
            searchQuery={leaderboardSearch}
            onSearch={handleLeaderboardSearch}
          />
        )}

        {activeTab === 'activity' && (
          <RecentActivity activities={recentActivity} />
        )}

        {activeTab === 'find-friends' && (
          <FindFriends onUpdate={() => {
            loadUsers()
            loadContactRequests()
          }} />
        )}

        {activeTab === 'requests' && (
          <ContactRequests
            requests={contactRequests}
            onUpdate={() => {
              loadContactRequests()
              loadUsers()
            }}
          />
        )}

        {activeTab === 'settings' && (
          <Settings
            currentUser={currentUser}
            onUpdate={(updatedUser) => {
              setCurrentUser(updatedUser)
            }}
          />
        )}
      </div>
    </div>
  )
}

// Login Screen Component (unchanged from previous version)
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
      localStorage.setItem('token', token)
      auth.getCurrentUser()
        .then(user => {
          onLogin(user)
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
    { emoji: '🌟', label: 'Going above & beyond', type: 'above-beyond' },
  ]

  return (
    <div className="user-card">
      <div className="user-header">
        <div className="user-avatar">{user.avatar}</div>
        <div className="user-details">
          <div className="user-name">{user.name}</div>
          <div className="user-points">⭐ {user.points} points</div>
          {user.organization && (
            <div className="user-org">🏢 {user.organization}</div>
          )}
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
                onPraise(user.id, option.type)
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

function Leaderboard({ users, currentType, onTypeChange, currentUser, pagination, currentPage, onPageChange, searchQuery, onSearch }) {
  const [localSearch, setLocalSearch] = useState(searchQuery)

  const handleSearchChange = (e) => {
    const value = e.target.value
    setLocalSearch(value)
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    onSearch(localSearch)
  }

  const getRankDisplay = (user) => {
    const rank = user.rank
    if (rank === 1) return '🥇'
    if (rank === 2) return '🥈'
    if (rank === 3) return '🥉'
    return `#${rank}`
  }

  const getRankClass = (user) => {
    const rank = user.rank
    if (rank === 1) return 'top-1'
    if (rank === 2) return 'top-2'
    if (rank === 3) return 'top-3'
    return ''
  }

  return (
    <div className="leaderboard">
      <h2>🏆 Leaderboard</h2>

      <div className="leaderboard-filters">
        <button
          className={`filter-button ${currentType === 'global' ? 'active' : ''}`}
          onClick={() => onTypeChange('global')}
        >
          🌍 Global
        </button>
        <button
          className={`filter-button ${currentType === 'friends' ? 'active' : ''}`}
          onClick={() => onTypeChange('friends')}
        >
          👥 Friends
        </button>
        {currentUser?.organization && (
          <button
            className={`filter-button ${currentType === 'organization' ? 'active' : ''}`}
            onClick={() => onTypeChange('organization')}
          >
            🏢 {currentUser.organization}
          </button>
        )}
      </div>

      <div className="search-bar">
        <form onSubmit={handleSearchSubmit}>
          <input
            type="text"
            className="search-input"
            placeholder="Search leaderboard by name..."
            value={localSearch}
            onChange={handleSearchChange}
          />
        </form>
      </div>

      {pagination && (
        <div className="leaderboard-info-bar" style={{
          padding: '0.75rem 1rem',
          background: 'var(--bg-light)',
          borderRadius: '8px',
          marginBottom: '1rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '0.875rem',
          color: 'var(--text-gray)'
        }}>
          <span>
            Showing {users.length > 0 ? (currentPage - 1) * 10 + 1 : 0} - {(currentPage - 1) * 10 + users.length} of {pagination.total} users
          </span>
          <span>Page {currentPage} of {pagination.totalPages}</span>
        </div>
      )}

      <div className="leaderboard-list">
        {users.length > 0 ? (
          users.map((user) => (
            <div key={user.id} className="leaderboard-item">
              <div className={`leaderboard-rank ${getRankClass(user)}`}>
                {getRankDisplay(user)}
              </div>
              <div className="leaderboard-avatar">{user.avatar}</div>
              <div className="leaderboard-info">
                <div className="leaderboard-name">{user.name}</div>
                <div className="leaderboard-stats">Most praised {currentType === 'organization' ? 'in your org' : currentType === 'friends' ? 'friend' : 'globally'}</div>
              </div>
              <div className="leaderboard-points">⭐ {user.points}</div>
            </div>
          ))
        ) : (
          <p>No users found. {currentType === 'friends' && !searchQuery && 'Add some friends to see them here!'}</p>
        )}
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="pagination" style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '0.5rem',
          marginTop: '1.5rem',
          padding: '1rem'
        }}>
          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="filter-button"
            style={{
              opacity: currentPage === 1 ? 0.5 : 1,
              cursor: currentPage === 1 ? 'not-allowed' : 'pointer'
            }}
          >
            ← Previous
          </button>

          {[...Array(Math.min(5, pagination.totalPages))].map((_, i) => {
            let pageNum
            if (pagination.totalPages <= 5) {
              pageNum = i + 1
            } else if (currentPage <= 3) {
              pageNum = i + 1
            } else if (currentPage >= pagination.totalPages - 2) {
              pageNum = pagination.totalPages - 4 + i
            } else {
              pageNum = currentPage - 2 + i
            }

            return (
              <button
                key={pageNum}
                onClick={() => onPageChange(pageNum)}
                className={`filter-button ${currentPage === pageNum ? 'active' : ''}`}
              >
                {pageNum}
              </button>
            )
          })}

          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === pagination.totalPages}
            className="filter-button"
            style={{
              opacity: currentPage === pagination.totalPages ? 0.5 : 1,
              cursor: currentPage === pagination.totalPages ? 'not-allowed' : 'pointer'
            }}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  )
}

function RecentActivity({ activities }) {
  // Helper function to format relative time
  const getTimeAgo = (timestamp) => {
    const now = new Date()
    const activityTime = new Date(timestamp)
    const diffInSeconds = Math.floor((now - activityTime) / 1000)

    if (diffInSeconds < 60) {
      return `${diffInSeconds} second${diffInSeconds !== 1 ? 's' : ''} ago`
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60)
      return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600)
      return `${hours} hour${hours !== 1 ? 's' : ''} ago`
    } else {
      const days = Math.floor(diffInSeconds / 86400)
      return `${days} day${days !== 1 ? 's' : ''} ago`
    }
  }

  // Helper to get praise type emoji (matching UserCard praise options)
  const getPraiseEmoji = (type) => {
    const emojiMap = {
      'help': '🤝',
      'idea': '💡',
      'kindness': '❤️',
      'work': '🎯',
      'above-beyond': '🌟'
    }
    return emojiMap[type] || '👏'
  }

  // Helper to get praise type label (matching UserCard praise options)
  const getPraiseLabel = (type) => {
    const labelMap = {
      'help': 'Helped me out',
      'idea': 'Great idea',
      'kindness': 'Act of kindness',
      'work': 'Excellent work',
      'above-beyond': 'Going above & beyond'
    }
    return labelMap[type] || type
  }

  return (
    <div className="activity-feed">
      <h2>📰 Recent Activity</h2>
      <p style={{ color: 'var(--text-gray)', marginBottom: '1.5rem' }}>
        Latest {activities.length} praise activities across the platform
      </p>

      <div className="activity-list">
        {activities.length > 0 ? (
          activities.map((activity) => (
            <div key={activity.id} className="activity-item">
              <div className="activity-avatars">
                <div className="activity-avatar activity-avatar-from">
                  {activity.fromUser?.avatar}
                </div>
                <div className="activity-arrow">→</div>
                <div className="activity-avatar activity-avatar-to">
                  {activity.toUser?.avatar}
                </div>
              </div>

              <div className="activity-content">
                <div className="activity-text">
                  <strong>{activity.fromUser?.name}</strong> praised{' '}
                  <strong>{activity.toUser?.name}</strong> for{' '}
                  <span className="activity-type">
                    {getPraiseEmoji(activity.type)} {getPraiseLabel(activity.type)}
                  </span>
                </div>
                {activity.message && (
                  <div className="activity-message">"{activity.message}"</div>
                )}
                <div className="activity-meta">
                  <span className="activity-points">+{activity.points} points</span>
                  <span className="activity-time">{getTimeAgo(activity.createdAt)}</span>
                </div>
              </div>
            </div>
          ))
        ) : (
          <p>No recent activity yet. Be the first to praise someone!</p>
        )}
      </div>
    </div>
  )
}

function FindFriends({ onUpdate }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [inviteEmail, setInviteEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState(null)

  const handleSearch = async (query) => {
    setSearchQuery(query)
    if (query.length < 2) {
      setSearchResults([])
      return
    }

    try {
      const results = await usersAPI.search(query)
      setSearchResults(results)
    } catch (err) {
      console.error('Search error:', err)
    }
  }

  const handleAddFriend = async (userId) => {
    try {
      await contactsAPI.sendRequest(userId)
      setMessage({ type: 'success', text: 'Friend request sent!' })
      setTimeout(() => setMessage(null), 3000)
      onUpdate()
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    }
  }

  const handleInvite = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await invitationsAPI.send(inviteEmail)
      setMessage({ type: 'success', text: `Invitation sent to ${inviteEmail}!` })
      setInviteEmail('')
      setTimeout(() => setMessage(null), 3000)
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="find-friends">
      <h2>👥 Find & Add Friends</h2>

      <div className="search-bar">
        <input
          type="text"
          className="search-input"
          placeholder="🔍 Search users by name or email..."
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
        />
      </div>

      {message && (
        <div className={`message ${message.type}`} style={{
          padding: '1rem',
          borderRadius: '8px',
          marginBottom: '1rem',
          background: message.type === 'success' ? 'var(--success-green)' : 'var(--accent-pink)',
          color: 'white'
        }}>
          {message.text}
        </div>
      )}

      {searchResults.length > 0 && (
        <div className="user-grid" style={{ marginBottom: '2rem' }}>
          {searchResults.map(user => (
            <div key={user.id} className="user-card">
              <div className="user-header">
                <div className="user-avatar">{user.avatar}</div>
                <div className="user-details">
                  <div className="user-name">{user.name}</div>
                  <div className="user-points">⭐ {user.points} points</div>
                  {user.organization && (
                    <div className="user-org">🏢 {user.organization}</div>
                  )}
                </div>
              </div>
              <button
                className="praise-button"
                onClick={() => handleAddFriend(user.id)}
              >
                ➕ Add Friend
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="invite-section" style={{
        background: 'var(--bg-white)',
        padding: '2rem',
        borderRadius: '16px',
        boxShadow: '0 2px 8px var(--shadow)'
      }}>
        <h3>📧 Invite by Email</h3>
        <p style={{ color: 'var(--text-gray)', marginBottom: '1rem' }}>
          Know someone who should join Prazed? Send them an invitation!
        </p>
        <form onSubmit={handleInvite} style={{ display: 'flex', gap: '1rem' }}>
          <input
            type="email"
            className="search-input"
            placeholder="friend@example.com"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            required
            style={{ flex: 1, margin: 0 }}
          />
          <button
            type="submit"
            className="login-button"
            disabled={loading}
            style={{ minWidth: '120px' }}
          >
            {loading ? 'Sending...' : 'Send Invite'}
          </button>
        </form>
      </div>
    </div>
  )
}

function ContactRequests({ requests, onUpdate }) {
  const handleAccept = async (requestId) => {
    try {
      await contactsAPI.acceptRequest(requestId)
      onUpdate()
    } catch (err) {
      console.error('Failed to accept request:', err)
    }
  }

  const handleReject = async (requestId) => {
    try {
      await contactsAPI.rejectRequest(requestId)
      onUpdate()
    } catch (err) {
      console.error('Failed to reject request:', err)
    }
  }

  return (
    <div className="contact-requests">
      <h2>📬 Friend Requests</h2>

      {requests.length > 0 ? (
        <div className="user-grid">
          {requests.map(request => (
            <div key={request.id} className="user-card">
              <div className="user-header">
                <div className="user-avatar">{request.fromUser.avatar}</div>
                <div className="user-details">
                  <div className="user-name">{request.fromUser.name}</div>
                  <div className="user-points">⭐ {request.fromUser.points} points</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  className="praise-button"
                  onClick={() => handleAccept(request.id)}
                  style={{ flex: 1 }}
                >
                  ✅ Accept
                </button>
                <button
                  onClick={() => handleReject(request.id)}
                  style={{
                    flex: 1,
                    background: 'var(--bg-light)',
                    color: 'var(--text-gray)'
                  }}
                >
                  ❌ Decline
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p>No pending friend requests.</p>
      )}
    </div>
  )
}

function ThemeSelector({ currentTheme, onThemeChange }) {
  const [showMenu, setShowMenu] = useState(false)

  const themes = [
    { id: 'vibrant', name: 'Vibrant', icon: '🎨', description: 'Bold & Playful' },
    { id: 'minimal', name: 'Minimal', icon: '✨', description: 'Clean & Simple' },
    { id: 'dark', name: 'Dark', icon: '🌙', description: 'Night Mode' }
  ]

  const currentThemeData = themes.find(t => t.id === currentTheme)

  return (
    <div className="theme-selector" style={{ position: 'relative' }}>
      <button
        onClick={() => setShowMenu(!showMenu)}
        className="theme-button"
        style={{
          background: 'var(--bg-light)',
          color: 'var(--text-dark)',
          padding: '0.5rem 1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          fontSize: '0.875rem'
        }}
      >
        <span>{currentThemeData.icon}</span>
        <span>{currentThemeData.name}</span>
      </button>

      {showMenu && (
        <>
          <div
            className="theme-overlay"
            onClick={() => setShowMenu(false)}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 999
            }}
          />
          <div
            className="theme-menu"
            style={{
              position: 'absolute',
              top: '100%',
              right: 0,
              marginTop: '0.5rem',
              background: 'var(--bg-white)',
              border: '1px solid var(--border-light, #E5E5E5)',
              borderRadius: '12px',
              boxShadow: '0 8px 24px var(--shadow)',
              padding: '0.5rem',
              minWidth: '200px',
              zIndex: 1000
            }}
          >
            {themes.map(theme => (
              <button
                key={theme.id}
                onClick={() => {
                  onThemeChange(theme.id)
                  setShowMenu(false)
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.75rem 1rem',
                  background: currentTheme === theme.id ? 'var(--bg-light)' : 'transparent',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'background 0.2s',
                  boxShadow: 'none'
                }}
                onMouseEnter={(e) => {
                  if (currentTheme !== theme.id) {
                    e.currentTarget.style.background = 'var(--bg-light)'
                  }
                }}
                onMouseLeave={(e) => {
                  if (currentTheme !== theme.id) {
                    e.currentTarget.style.background = 'transparent'
                  }
                }}
              >
                <span style={{ fontSize: '1.5rem' }}>{theme.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{
                    fontWeight: currentTheme === theme.id ? '700' : '600',
                    color: 'var(--text-dark)',
                    marginBottom: '0.125rem'
                  }}>
                    {theme.name}
                  </div>
                  <div style={{
                    fontSize: '0.75rem',
                    color: 'var(--text-gray)'
                  }}>
                    {theme.description}
                  </div>
                </div>
                {currentTheme === theme.id && (
                  <span style={{ color: 'var(--primary-blue)' }}>✓</span>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// Settings Component
function Settings({ currentUser, onUpdate }) {
  const [visibility, setVisibility] = useState(currentUser?.visibility || 'global')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)

  const handleUpdateVisibility = async (newVisibility) => {
    setSaving(true)
    setMessage(null)

    try {
      const updatedUser = await usersAPI.updateVisibility(newVisibility)
      setVisibility(newVisibility)
      onUpdate(updatedUser)
      setMessage({ type: 'success', text: 'Visibility updated successfully!' })
    } catch (error) {
      console.error('Error updating visibility:', error)
      setMessage({ type: 'error', text: error.message || 'Failed to update visibility' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="settings-container">
      <h2>⚙️ Settings</h2>

      <div className="settings-section">
        <h3>Privacy & Visibility</h3>
        <p className="settings-description">
          Control who can see your profile on the leaderboards. This affects which leaderboards you appear on.
        </p>

        <div className="visibility-options">
          <button
            className={`visibility-option ${visibility === 'global' ? 'active' : ''}`}
            onClick={() => handleUpdateVisibility('global')}
            disabled={saving}
          >
            <div className="option-icon">🌍</div>
            <div className="option-content">
              <div className="option-title">Global</div>
              <div className="option-description">Visible to everyone on the platform</div>
            </div>
            {visibility === 'global' && <div className="option-check">✓</div>}
          </button>

          <button
            className={`visibility-option ${visibility === 'friends' ? 'active' : ''}`}
            onClick={() => handleUpdateVisibility('friends')}
            disabled={saving}
          >
            <div className="option-icon">👥</div>
            <div className="option-content">
              <div className="option-title">Friends Only</div>
              <div className="option-description">Only visible to your friends</div>
            </div>
            {visibility === 'friends' && <div className="option-check">✓</div>}
          </button>

          <button
            className={`visibility-option ${visibility === 'organization' ? 'active' : ''}`}
            onClick={() => handleUpdateVisibility('organization')}
            disabled={saving}
          >
            <div className="option-icon">🏢</div>
            <div className="option-content">
              <div className="option-title">Organization Only</div>
              <div className="option-description">Only visible to your organization ({currentUser?.organization})</div>
            </div>
            {visibility === 'organization' && <div className="option-check">✓</div>}
          </button>
        </div>

        {message && (
          <div className={`settings-message ${message.type}`}>
            {message.text}
          </div>
        )}
      </div>

      <div className="settings-section">
        <h3>Profile Information</h3>
        <div className="profile-info">
          <div className="info-row">
            <span className="info-label">Name:</span>
            <span className="info-value">{currentUser?.name}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Email:</span>
            <span className="info-value">{currentUser?.email}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Organization:</span>
            <span className="info-value">{currentUser?.organization}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Total Points:</span>
            <span className="info-value">{currentUser?.points}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
