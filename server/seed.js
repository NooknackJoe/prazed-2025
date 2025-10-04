import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import bcrypt from 'bcryptjs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DB_PATH = path.join(__dirname, 'data.json')

// Configuration
const NUM_USERS = 1000
const NUM_PRAISES = 1000
const CONTACTS_PER_USER = 15 // Average number of friends per user

// Sample data for realistic generation
const firstNames = [
  'James', 'Mary', 'John', 'Patricia', 'Robert', 'Jennifer', 'Michael', 'Linda',
  'William', 'Barbara', 'David', 'Elizabeth', 'Richard', 'Susan', 'Joseph', 'Jessica',
  'Thomas', 'Sarah', 'Charles', 'Karen', 'Christopher', 'Nancy', 'Daniel', 'Lisa',
  'Matthew', 'Betty', 'Anthony', 'Margaret', 'Mark', 'Sandra', 'Donald', 'Ashley',
  'Steven', 'Kimberly', 'Paul', 'Emily', 'Andrew', 'Donna', 'Joshua', 'Michelle',
  'Kenneth', 'Carol', 'Kevin', 'Amanda', 'Brian', 'Dorothy', 'George', 'Melissa',
  'Edward', 'Deborah', 'Ronald', 'Stephanie', 'Timothy', 'Rebecca', 'Jason', 'Sharon',
  'Jeffrey', 'Laura', 'Ryan', 'Cynthia', 'Jacob', 'Kathleen', 'Gary', 'Amy',
  'Nicholas', 'Shirley', 'Eric', 'Angela', 'Jonathan', 'Helen', 'Stephen', 'Anna',
  'Larry', 'Brenda', 'Justin', 'Pamela', 'Scott', 'Nicole', 'Brandon', 'Emma',
  'Benjamin', 'Samantha', 'Samuel', 'Katherine', 'Raymond', 'Christine', 'Patrick', 'Debra',
  'Alexander', 'Rachel', 'Jack', 'Catherine', 'Dennis', 'Carolyn', 'Jerry', 'Janet',
  'Tyler', 'Ruth', 'Aaron', 'Maria', 'Jose', 'Heather', 'Adam', 'Diane'
]

const lastNames = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
  'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas',
  'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson', 'White',
  'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson', 'Walker', 'Young',
  'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores',
  'Green', 'Adams', 'Nelson', 'Baker', 'Hall', 'Rivera', 'Campbell', 'Mitchell',
  'Carter', 'Roberts', 'Gomez', 'Phillips', 'Evans', 'Turner', 'Diaz', 'Parker',
  'Cruz', 'Edwards', 'Collins', 'Reyes', 'Stewart', 'Morris', 'Morales', 'Murphy',
  'Cook', 'Rogers', 'Gutierrez', 'Ortiz', 'Morgan', 'Cooper', 'Peterson', 'Bailey',
  'Reed', 'Kelly', 'Howard', 'Ramos', 'Kim', 'Cox', 'Ward', 'Richardson',
  'Watson', 'Brooks', 'Chavez', 'Wood', 'James', 'Bennett', 'Gray', 'Mendoza',
  'Ruiz', 'Hughes', 'Price', 'Alvarez', 'Castillo', 'Sanders', 'Patel', 'Myers'
]

const companies = [
  'acmecorp', 'techstart', 'innovate', 'globalinc', 'venture', 'dynamics',
  'solutions', 'systems', 'enterprises', 'consulting', 'digital', 'cloud',
  'datatech', 'fintech', 'healthtech', 'edutech', 'retail', 'logistics',
  'manufacturing', 'biotech', 'energy', 'media', 'telecom', 'automotive',
  'aerospace', 'pharma', 'finance', 'insurance', 'realestate', 'construction'
]

const praiseTypes = ['help', 'idea', 'kindness', 'work', 'above-beyond']

const praiseMessages = {
  help: [
    'Thanks for helping me debug that issue!',
    'Really appreciate your assistance with the project',
    'You saved me hours of work, thank you!',
    'Thanks for jumping in when I needed help',
    'Your expertise really made a difference'
  ],
  idea: [
    'Brilliant suggestion in the meeting!',
    'Your idea really improved our approach',
    'Great thinking on that solution',
    'Love the creative approach you proposed',
    'That innovation is going to make a big impact'
  ],
  kindness: [
    'Thanks for being such a positive presence',
    'Your kindness brightens everyone\'s day',
    'Really appreciate your thoughtfulness',
    'Thanks for always being so supportive',
    'Your positivity is contagious!'
  ],
  work: [
    'Outstanding work on the last sprint',
    'Your attention to detail is impressive',
    'Great execution on that deliverable',
    'Excellent job on the presentation',
    'Your work quality is consistently amazing'
  ],
  'above-beyond': [
    'You went way above and beyond on this',
    'Incredible effort, thank you!',
    'You really exceeded expectations',
    'Thank you for your extraordinary commitment',
    'Your dedication is truly inspiring'
  ]
}

// Helper functions
function randomElement(array) {
  return array[Math.floor(Math.random() * array.length)]
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function generateEmail(firstName, lastName, company) {
  const variants = [
    `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${company}.com`,
    `${firstName.toLowerCase()}${lastName.toLowerCase()}@${company}.com`,
    `${firstName.toLowerCase()}${randomInt(1, 99)}@${company}.com`,
    `${firstName.charAt(0).toLowerCase()}${lastName.toLowerCase()}@${company}.com`
  ]
  return randomElement(variants)
}

function generateUsers(count) {
  console.log(`Generating ${count} users...`)
  const users = []
  const usedEmails = new Set()

  for (let i = 0; i < count; i++) {
    const firstName = randomElement(firstNames)
    const lastName = randomElement(lastNames)
    const company = randomElement(companies)

    let email = generateEmail(firstName, lastName, company)

    // Ensure unique emails
    while (usedEmails.has(email)) {
      email = generateEmail(firstName, lastName, company + randomInt(1, 99))
    }
    usedEmails.add(email)

    const name = `${firstName} ${lastName}`
    const avatar = firstName.charAt(0).toUpperCase() + lastName.charAt(0).toUpperCase()
    const emailDomain = email.split('@')[1]
    const organization = emailDomain.split('.')[0]

    users.push({
      id: `user_${i + 1}`,
      email,
      password: null, // OAuth users (for performance, skip password hashing)
      name,
      avatar,
      oauthProvider: randomElement(['google', 'microsoft', null]),
      oauthId: `oauth_${i + 1}`,
      organization,
      emailDomain,
      points: 0, // Will be calculated from praises
      visibility: randomElement(['global', 'global', 'global', 'global', 'friends']), // 80% global
      createdAt: new Date(Date.now() - randomInt(0, 365 * 24 * 60 * 60 * 1000)).toISOString() // Last year
    })

    if ((i + 1) % 100 === 0) {
      console.log(`  Generated ${i + 1}/${count} users`)
    }
  }

  console.log(`✓ Generated ${users.length} users`)
  return users
}

function generateContacts(users, avgContactsPerUser) {
  console.log(`Generating contacts (avg ${avgContactsPerUser} per user)...`)
  const contacts = []
  const contactPairs = new Set()

  // Create contact network
  for (let i = 0; i < users.length; i++) {
    const user = users[i]
    const numContacts = randomInt(Math.max(1, avgContactsPerUser - 5), avgContactsPerUser + 5)

    for (let j = 0; j < numContacts; j++) {
      // Pick a random user (not self)
      let contactUser = randomElement(users)
      let attempts = 0

      while ((contactUser.id === user.id ||
              contactPairs.has(`${user.id}_${contactUser.id}`) ||
              contactPairs.has(`${contactUser.id}_${user.id}`)) &&
              attempts < 20) {
        contactUser = randomElement(users)
        attempts++
      }

      if (attempts < 20) {
        const pairKey = `${user.id}_${contactUser.id}`
        contactPairs.add(pairKey)

        contacts.push({
          id: `contact_${contacts.length + 1}`,
          userId1: user.id,
          userId2: contactUser.id,
          createdAt: new Date(Date.now() - randomInt(0, 180 * 24 * 60 * 60 * 1000)).toISOString() // Last 6 months
        })
      }
    }

    if ((i + 1) % 100 === 0) {
      console.log(`  Generated contacts for ${i + 1}/${users.length} users`)
    }
  }

  console.log(`✓ Generated ${contacts.length} contact relationships`)
  return contacts
}

function generatePraises(users, contacts, count) {
  console.log(`Generating ${count} praises...`)
  const praises = []
  const userPointsMap = new Map()

  // Build contact map for easier lookup
  const contactMap = new Map()
  contacts.forEach(contact => {
    if (!contactMap.has(contact.userId1)) contactMap.set(contact.userId1, [])
    if (!contactMap.has(contact.userId2)) contactMap.set(contact.userId2, [])
    contactMap.get(contact.userId1).push(contact.userId2)
    contactMap.get(contact.userId2).push(contact.userId1)
  })

  for (let i = 0; i < count; i++) {
    const fromUser = randomElement(users)
    let toUser

    // 70% chance to praise a contact, 30% chance to praise anyone
    if (Math.random() < 0.7 && contactMap.has(fromUser.id) && contactMap.get(fromUser.id).length > 0) {
      const contactIds = contactMap.get(fromUser.id)
      const toUserId = randomElement(contactIds)
      toUser = users.find(u => u.id === toUserId)
    } else {
      toUser = randomElement(users)
      // Ensure not praising self
      let attempts = 0
      while (toUser.id === fromUser.id && attempts < 10) {
        toUser = randomElement(users)
        attempts++
      }
    }

    if (toUser && toUser.id !== fromUser.id) {
      const type = randomElement(praiseTypes)
      const message = randomElement(praiseMessages[type])
      const points = 10

      praises.push({
        id: `praise_${i + 1}`,
        fromUserId: fromUser.id,
        toUserId: toUser.id,
        type,
        message,
        points,
        createdAt: new Date(Date.now() - randomInt(0, 90 * 24 * 60 * 60 * 1000)).toISOString() // Last 3 months
      })

      // Track points
      userPointsMap.set(toUser.id, (userPointsMap.get(toUser.id) || 0) + points)
    }

    if ((i + 1) % 100 === 0) {
      console.log(`  Generated ${i + 1}/${count} praises`)
    }
  }

  // Update user points
  console.log('Updating user points...')
  users.forEach(user => {
    user.points = userPointsMap.get(user.id) || 0
  })

  console.log(`✓ Generated ${praises.length} praises`)
  return praises
}

function generateContactRequests(users, contacts) {
  console.log('Generating pending contact requests...')
  const contactRequests = []
  const existingPairs = new Set()

  // Track existing contacts
  contacts.forEach(c => {
    existingPairs.add(`${c.userId1}_${c.userId2}`)
    existingPairs.add(`${c.userId2}_${c.userId1}`)
  })

  // Generate 20-30 pending requests
  const numRequests = randomInt(20, 30)

  for (let i = 0; i < numRequests; i++) {
    const fromUser = randomElement(users)
    let toUser = randomElement(users)
    let attempts = 0

    while ((toUser.id === fromUser.id ||
            existingPairs.has(`${fromUser.id}_${toUser.id}`) ||
            existingPairs.has(`${toUser.id}_${fromUser.id}`)) &&
            attempts < 20) {
      toUser = randomElement(users)
      attempts++
    }

    if (attempts < 20) {
      contactRequests.push({
        id: `request_${i + 1}`,
        fromUserId: fromUser.id,
        toUserId: toUser.id,
        status: 'pending',
        createdAt: new Date(Date.now() - randomInt(0, 7 * 24 * 60 * 60 * 1000)).toISOString() // Last week
      })

      existingPairs.add(`${fromUser.id}_${toUser.id}`)
    }
  }

  console.log(`✓ Generated ${contactRequests.length} pending contact requests`)
  return contactRequests
}

function generateInvitations(users) {
  console.log('Generating email invitations...')
  const invitations = []
  const numInvitations = randomInt(10, 20)

  for (let i = 0; i < numInvitations; i++) {
    const fromUser = randomElement(users)
    const email = generateEmail(randomElement(firstNames), randomElement(lastNames), randomElement(companies))

    invitations.push({
      id: `invitation_${i + 1}`,
      fromUserId: fromUser.id,
      email,
      status: 'pending',
      createdAt: new Date(Date.now() - randomInt(0, 14 * 24 * 60 * 60 * 1000)).toISOString() // Last 2 weeks
    })
  }

  console.log(`✓ Generated ${invitations.length} pending invitations`)
  return invitations
}

async function generateSeedData() {
  console.log('\n🌱 Starting seed data generation...\n')
  console.log(`Configuration:`)
  console.log(`  - Users: ${NUM_USERS}`)
  console.log(`  - Praises: ${NUM_PRAISES}`)
  console.log(`  - Avg contacts per user: ${CONTACTS_PER_USER}\n`)

  const startTime = Date.now()

  // Check for existing database and preserve real users
  let existingRealUsers = []
  let existingData = null

  try {
    const existingFile = await fs.readFile(DB_PATH, 'utf-8')
    existingData = JSON.parse(existingFile)

    // Preserve users that were NOT created by seed (don't have 'user_' prefix in ID)
    existingRealUsers = existingData.users.filter(u => !u.id.startsWith('user_'))

    if (existingRealUsers.length > 0) {
      console.log(`📋 Preserving ${existingRealUsers.length} existing user account(s):`)
      existingRealUsers.forEach(u => {
        console.log(`  - ${u.name} (${u.email})`)
      })
      console.log()
    }
  } catch (error) {
    console.log('No existing database found, starting fresh\n')
  }

  // Generate all data
  const users = generateUsers(NUM_USERS)
  const contacts = generateContacts(users, CONTACTS_PER_USER)
  const praises = generatePraises(users, contacts, NUM_PRAISES)
  const contactRequests = generateContactRequests(users, contacts)
  const invitations = generateInvitations(users)

  // Merge real users with seed users
  const allUsers = [...existingRealUsers, ...users]

  const data = {
    users: allUsers,
    praises,
    contacts,
    contactRequests,
    invitations
  }

  // Write to database
  console.log('\nWriting to database...')
  await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2))

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(2)

  console.log('\n✨ Seed data generation complete!\n')
  console.log('Summary:')
  console.log(`  - Seed Users: ${users.length}`)
  if (existingRealUsers.length > 0) {
    console.log(`  - Preserved Users: ${existingRealUsers.length}`)
    console.log(`  - Total Users: ${allUsers.length}`)
  } else {
    console.log(`  - Total Users: ${users.length}`)
  }
  console.log(`  - Praises: ${praises.length}`)
  console.log(`  - Contacts: ${contacts.length}`)
  console.log(`  - Contact Requests: ${contactRequests.length}`)
  console.log(`  - Invitations: ${invitations.length}`)
  console.log(`  - Total Points Awarded: ${praises.length * 10}`)
  console.log(`  - Time elapsed: ${elapsed}s`)
  console.log(`\nDatabase: ${DB_PATH}`)

  // Show top 5 users by points (from seed users only)
  const topUsers = users.sort((a, b) => b.points - a.points).slice(0, 5)
  console.log('\nTop 5 Seed Users by Points:')
  topUsers.forEach((user, idx) => {
    console.log(`  ${idx + 1}. ${user.name} (${user.organization}) - ${user.points} points`)
  })
}

// Run seed generation
generateSeedData().catch(error => {
  console.error('Error generating seed data:', error)
  process.exit(1)
})
