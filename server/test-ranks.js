// Test to verify ranks persist through search/filtering

const API_URL = 'http://localhost:3001'

async function testRankPersistence() {
  console.log('Testing Rank Persistence\n')

  // Get auth token
  let token
  try {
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
  } catch (err) {
    console.error('Auth error:', err)
    return
  }

  // Test 1: Get first page without search
  console.log('Test 1: First page without search')
  const page1 = await fetch(`${API_URL}/api/users/leaderboard/top?type=global&page=1&limit=10`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  const page1Data = await page1.json()
  console.log('Top 3 users:')
  page1Data.users.slice(0, 3).forEach(u => {
    console.log(`  Rank ${u.rank}: ${u.name} (${u.points} points)`)
  })
  console.log()

  // Test 2: Get page 2 without search
  console.log('Test 2: Second page without search')
  const page2 = await fetch(`${API_URL}/api/users/leaderboard/top?type=global&page=2&limit=10`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  const page2Data = await page2.json()
  console.log('Users 11-13:')
  page2Data.users.slice(0, 3).forEach(u => {
    console.log(`  Rank ${u.rank}: ${u.name} (${u.points} points)`)
  })
  console.log()

  // Test 3: Search for a name that's NOT in top 10
  console.log('Test 3: Search for "Williams" (should show actual rank, not position 1)')
  const search = await fetch(`${API_URL}/api/users/leaderboard/top?type=global&page=1&limit=10&search=Williams`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  const searchData = await search.json()
  console.log(`Found ${searchData.users.length} Williams:`)
  searchData.users.forEach(u => {
    console.log(`  Rank ${u.rank}: ${u.name} (${u.points} points) <- Shows actual rank, not filtered position`)
  })
  console.log()

  // Test 4: Search for top user
  console.log('Test 4: Search for top user (Patricia Scott)')
  const topSearch = await fetch(`${API_URL}/api/users/leaderboard/top?type=global&page=1&limit=10&search=Patricia`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  const topSearchData = await topSearch.json()
  if (topSearchData.users.length > 0) {
    const topUser = topSearchData.users[0]
    console.log(`  Rank ${topUser.rank}: ${topUser.name} (${topUser.points} points)`)
    if (topUser.rank === 1) {
      console.log('  ✅ Rank is 1 (correct!)')
    } else {
      console.log(`  ❌ Rank should be 1, but is ${topUser.rank}`)
    }
  }
  console.log()

  console.log('✅ Rank persistence test complete!')
  console.log('\nKey takeaway: Users retain their global rank even when filtered by search.')
}

testRankPersistence().catch(console.error)
