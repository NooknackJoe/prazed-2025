import passport from 'passport'
import { Strategy as GoogleStrategy } from 'passport-google-oauth20'
import { Strategy as MicrosoftStrategy } from 'passport-microsoft'
import * as db from './db.js'

// Configure Google OAuth Strategy
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_ID !== 'your_google_client_id_here') {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: `http://localhost:${process.env.PORT}/api/auth/google/callback`,
        scope: ['profile', 'email']
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          // Check if user exists
          let user = await db.getUserByOAuthId('google', profile.id)

          if (!user) {
            // Check if user with this email exists
            const email = profile.emails?.[0]?.value
            if (email) {
              user = await db.getUserByEmail(email)
            }

            if (!user) {
              // Create new user
              user = await db.createUser({
                email: profile.emails?.[0]?.value || `google_${profile.id}@prazed.app`,
                name: profile.displayName || 'Google User',
                oauthProvider: 'google',
                oauthId: profile.id,
                password: null // OAuth users don't have passwords
              })
            } else {
              // Link OAuth to existing account
              await db.linkOAuthAccount(user.id, 'google', profile.id)
            }
          }

          done(null, user)
        } catch (error) {
          done(error, null)
        }
      }
    )
  )
}

// Configure Microsoft OAuth Strategy
if (process.env.MICROSOFT_CLIENT_ID && process.env.MICROSOFT_CLIENT_ID !== 'your_microsoft_client_id_here') {
  passport.use(
    new MicrosoftStrategy(
      {
        clientID: process.env.MICROSOFT_CLIENT_ID,
        clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
        callbackURL: `http://localhost:${process.env.PORT}/api/auth/microsoft/callback`,
        scope: ['user.read']
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          // Check if user exists
          let user = await db.getUserByOAuthId('microsoft', profile.id)

          if (!user) {
            // Check if user with this email exists
            const email = profile.emails?.[0]?.value
            if (email) {
              user = await db.getUserByEmail(email)
            }

            if (!user) {
              // Create new user
              user = await db.createUser({
                email: profile.emails?.[0]?.value || `microsoft_${profile.id}@prazed.app`,
                name: profile.displayName || 'Microsoft User',
                oauthProvider: 'microsoft',
                oauthId: profile.id,
                password: null // OAuth users don't have passwords
              })
            } else {
              // Link OAuth to existing account
              await db.linkOAuthAccount(user.id, 'microsoft', profile.id)
            }
          }

          done(null, user)
        } catch (error) {
          done(error, null)
        }
      }
    )
  )
}

// Serialize user for session
passport.serializeUser((user, done) => {
  done(null, user.id)
})

// Deserialize user from session
passport.deserializeUser(async (id, done) => {
  try {
    const user = await db.getUserById(id)
    done(null, user)
  } catch (error) {
    done(error, null)
  }
})

export default passport
