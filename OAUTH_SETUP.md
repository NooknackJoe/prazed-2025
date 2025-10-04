# OAuth Setup Guide for Prazed

This guide will help you set up Google and Microsoft OAuth authentication for Prazed.

## Google OAuth Setup

### 1. Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click "Select a project" → "New Project"
3. Enter project name: "Prazed" (or your preferred name)
4. Click "Create"

### 2. Enable Google+ API

1. In the Google Cloud Console, go to "APIs & Services" → "Library"
2. Search for "Google+ API"
3. Click on it and press "Enable"

### 3. Configure OAuth Consent Screen

1. Go to "APIs & Services" → "OAuth consent screen"
2. Select "External" (unless you have a Google Workspace)
3. Click "Create"
4. Fill in the required information:
   - App name: **Prazed**
   - User support email: Your email
   - Developer contact: Your email
5. Click "Save and Continue"
6. On the "Scopes" page, click "Add or Remove Scopes"
7. Add these scopes:
   - `userinfo.email`
   - `userinfo.profile`
8. Click "Save and Continue"
9. Add test users (your email) if in testing mode
10. Click "Save and Continue"

### 4. Create OAuth Credentials

1. Go to "APIs & Services" → "Credentials"
2. Click "Create Credentials" → "OAuth client ID"
3. Select "Web application"
4. Name: **Prazed Web Client**
5. Add Authorized JavaScript origins:
   - `http://localhost:3001`
   - `http://localhost:5173`
6. Add Authorized redirect URIs:
   - `http://localhost:3001/api/auth/google/callback`
7. Click "Create"
8. **Copy your Client ID and Client Secret**

### 5. Update Your .env File

Open `server/.env` and update:

```env
GOOGLE_CLIENT_ID=your_actual_client_id_here
GOOGLE_CLIENT_SECRET=your_actual_client_secret_here
```

---

## Microsoft OAuth Setup

### 1. Register an Application in Azure

1. Go to [Azure Portal](https://portal.azure.com/)
2. Navigate to "Microsoft Entra ID" (formerly Azure Active Directory)
3. Click "App registrations" → "New registration"
4. Fill in the details:
   - Name: **Prazed**
   - Supported account types: **Accounts in any organizational directory and personal Microsoft accounts**
   - Redirect URI:
     - Platform: **Web**
     - URI: `http://localhost:3001/api/auth/microsoft/callback`
5. Click "Register"

### 2. Get Your Application IDs

1. On the app overview page, copy the **Application (client) ID**
2. This is your `MICROSOFT_CLIENT_ID`

### 3. Create a Client Secret

1. In your app page, go to "Certificates & secrets"
2. Click "New client secret"
3. Add a description: **Prazed Secret**
4. Choose expiration: **24 months** (or your preference)
5. Click "Add"
6. **Copy the secret VALUE immediately** (it won't be shown again)
7. This is your `MICROSOFT_CLIENT_SECRET`

### 4. Configure API Permissions

1. Go to "API permissions"
2. Click "Add a permission"
3. Select "Microsoft Graph"
4. Select "Delegated permissions"
5. Add these permissions:
   - `User.Read`
   - `email`
   - `profile`
   - `openid`
6. Click "Add permissions"
7. (Optional) Click "Grant admin consent" if you have admin rights

### 5. Update Your .env File

Open `server/.env` and update:

```env
MICROSOFT_CLIENT_ID=your_actual_client_id_here
MICROSOFT_CLIENT_SECRET=your_actual_client_secret_here
```

---

## Testing OAuth

1. **Restart your backend server** to load the new environment variables:
   ```bash
   cd server
   npm start
   ```

2. **Open your app** at http://localhost:5173

3. **Click "Continue with Google"** or **"Continue with Microsoft"**

4. You should be redirected to the OAuth provider, asked to sign in and grant permissions, then redirected back to Prazed logged in!

---

## Production Setup

When deploying to production, you'll need to:

### Google OAuth
1. Update Authorized JavaScript origins to include your production domain
2. Update Authorized redirect URIs to include your production callback URL
3. Complete OAuth consent screen verification (required for public apps)

### Microsoft OAuth
1. Add your production redirect URI to the app registration
2. Update your production `.env` file with the same credentials

### Environment Variables
Update these in your production environment:
```env
CLIENT_URL=https://your-production-domain.com
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
MICROSOFT_CLIENT_ID=your_microsoft_client_id
MICROSOFT_CLIENT_SECRET=your_microsoft_client_secret
```

---

## Troubleshooting

### "redirect_uri_mismatch" Error
- Make sure the redirect URI in your OAuth provider settings exactly matches the one in your code
- For Google: `http://localhost:3001/api/auth/google/callback`
- For Microsoft: `http://localhost:3001/api/auth/microsoft/callback`

### "Invalid client" Error
- Double-check your Client ID and Client Secret in the `.env` file
- Make sure there are no extra spaces or quotes
- Restart your backend server after changing `.env`

### OAuth Buttons Don't Work
- Make sure your backend server is running on port 3001
- Check the browser console for errors
- Verify CORS is properly configured in your backend

### "Authentication failed" Message
- Check the backend server logs for detailed error messages
- Verify all required permissions/scopes are granted in your OAuth app settings

---

## Security Notes

- Never commit your `.env` file to version control
- Keep your client secrets secure
- In production, use HTTPS for all OAuth flows
- Regularly rotate your client secrets
- Monitor OAuth usage in your provider's console

---

## Support

If you encounter any issues:
1. Check the browser console for frontend errors
2. Check the backend server logs for API errors
3. Verify all environment variables are set correctly
4. Ensure OAuth apps are properly configured in both Google and Microsoft consoles
