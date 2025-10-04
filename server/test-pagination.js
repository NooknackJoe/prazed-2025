// Quick test script for pagination API

const API_URL = 'http://localhost:3001'

// First, login to get a token
async function testPagination() {
  console.log('Testing Leaderboard Pagination API\n')

  // Register a test user or login
  let token
  try {
    const registerResponse = await fetch(`${API_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test@test.com',
        password: 'password123',
        name: 'Test User'
      })
    })
    const registerData = await registerResponse.json()
    token = registerData.token

    if (!token) {
      // Try login instead
      const loginResponse = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'test@test.com',
          password: 'password123'
        })
      })
      const loginData = await loginResponse.json()
      token = loginData.token
    }
  } catch (err) {
    console.error('Auth error:', err)
    return
  }

  if (!token) {
    console.error('Failed to get auth token')
    return
  }

  console.log('✓ Authenticated\n')

  // Test 1: Get first page
  console.log('Test 1: First page (10 users)')
  const page1 = await fetch(`${API_URL}/api/users/leaderboard/top?type=global&page=1&limit=10`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  const page1Data = await page1.json()
  console.log('Response:', JSON.stringify(page1Data, null, 2))

  if (page1Data.pagination) {
    console.log(`  Total users: ${page1Data.pagination.total}`)
    console.log(`  Total pages: ${page1Data.pagination.totalPages}`)
    console.log(`  Current page: ${page1Data.pagination.page}`)
    console.log(`  Users on page: ${page1Data.users.length}`)
    console.log(`  Top user: ${page1Data.users[0]?.name} (${page1Data.users[0]?.points} points)`)
  }
  console.log()

  // Test 2: Get second page
  console.log('Test 2: Second page (next 10 users)')
  const page2 = await fetch(`${API_URL}/api/users/leaderboard/top?type=global&page=2&limit=10`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  const page2Data = await page2.json()
  console.log(`  Current page: ${page2Data.pagination.page}`)
  console.log(`  Users on page: ${page2Data.users.length}`)
  console.log(`  Top user on page 2: ${page2Data.users[0]?.name} (${page2Data.users[0]?.points} points)`)
  console.log()

  // Test 3: Search by name
  console.log('Test 3: Search for "James"')
  const search = await fetch(`${API_URL}/api/users/leaderboard/top?type=global&page=1&limit=10&search=James`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  const searchData = await search.json()
  console.log(`  Total matching: ${searchData.pagination.total}`)
  console.log(`  Results on page: ${searchData.users.length}`)
  if (searchData.users.length > 0) {
    console.log(`  First result: ${searchData.users[0]?.name}`)
  }
  console.log()

  // Test 4: Friends leaderboard
  console.log('Test 4: Friends leaderboard')
  const friends = await fetch(`${API_URL}/api/users/leaderboard/top?type=friends&page=1&limit=10`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  const friendsData = await friends.json()
  console.log(`  Total friends: ${friendsData.pagination.total}`)
  console.log(`  Friends on page: ${friendsData.users.length}`)
  console.log()

  // Test 5: Organization leaderboard
  console.log('Test 5: Organization leaderboard')
  const org = await fetch(`${API_URL}/api/users/leaderboard/top?type=organization&page=1&limit=10`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  const orgData = await org.json()
  console.log(`  Total in org: ${orgData.pagination.total}`)
  console.log(`  Users on page: ${orgData.users.length}`)
  console.log()

  console.log('✅ All pagination tests complete!')
}

testPagination().catch(console.error)
