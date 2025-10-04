// Test recent activity API

const API_URL = 'http://localhost:3001'

async function testActivity() {
  console.log('Testing Recent Activity API\n')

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

  // Get recent activity
  const response = await fetch(`${API_URL}/api/praises/recent?limit=10`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  const activities = await response.json()

  console.log(`Found ${activities.length} recent activities:\n`)

  activities.forEach((activity, i) => {
    console.log(`${i + 1}. ${activity.fromUser?.name} → ${activity.toUser?.name}`)
    console.log(`   Type: ${activity.type}`)
    console.log(`   Message: "${activity.message}"`)
    console.log(`   Points: +${activity.points}`)
    console.log(`   Time: ${new Date(activity.createdAt).toLocaleString()}`)
    console.log()
  })

  console.log('✅ Test complete!')
}

testActivity().catch(console.error)
