// Update Amanda Davis to global visibility
import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DB_PATH = path.join(__dirname, 'data.json')

async function updateAmanda() {
  try {
    const data = await fs.readFile(DB_PATH, 'utf-8')
    const db = JSON.parse(data)

    const amanda = db.users.find(u => u.name === 'Amanda Davis')

    if (amanda) {
      console.log(`Found Amanda Davis:`)
      console.log(`  Current visibility: ${amanda.visibility}`)
      console.log(`  Current points: ${amanda.points}`)

      amanda.visibility = 'global'

      await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2))
      console.log(`\n✅ Updated Amanda Davis to global visibility!`)
    } else {
      console.log('❌ Amanda Davis not found in database')
    }
  } catch (error) {
    console.error('Error:', error)
  }
}

updateAmanda()
