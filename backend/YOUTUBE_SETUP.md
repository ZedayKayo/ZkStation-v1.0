# YouTube Auto Uploader - Setup Guide

This guide will help you set up the YouTube auto uploader system in ChatterBox.

## Prerequisites

- Google Account with access to create Google Cloud projects
- YouTube channel
- ChatterBox backend and frontend running

## Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click **Select a project** → **NEW PROJECT**
3. Enter a project name (e.g., "ChatterBox YouTube Uploader")
4. Click **CREATE**

## Step 2: Enable YouTube Data API v3

1. In your project, go to **APIs & Services** → **Library**
2. Search for "YouTube Data API v3"
3. Click on it and press **ENABLE**

## Step 3: Configure OAuth Consent Screen

1. Go to **APIs & Services** → **OAuth consent screen**
2. Select **External** (or Internal if using Google Workspace)
3. Click **CREATE**
4. Fill in the required fields:
   - **App name**: ChatterBox
   - **User support email**: Your email
   - **Developer contact information**: Your email
5. Click **SAVE AND CONTINUE**
6. On the **Scopes** page, click **ADD OR REMOVE SCOPES**
7. Add these YouTube scopes:
   - `.../auth/youtube`
   - `.../auth/youtube.upload`
   - `.../auth/youtube.force-ssl`
8. Click **UPDATE** → **SAVE AND CONTINUE**
9. On **Test users**, add your Google account email
10. Click **SAVE AND CONTINUE**

## Step 4: Create OAuth 2.0 Credentials

1. Go to **APIs & Services** → **Credentials**
2. Click **+ CREATE CREDENTIALS** → **OAuth client ID**
3. Select **Web application** as the application type
4. Enter a name: "ChatterBox Web Client"
5. Under **Authorized redirect URIs**, click **+ ADD URI**
6. Add: `http://localhost:8000/youtube/oauth/callback`
7. Click **CREATE**
8. **IMPORTANT**: Save your **Client ID** and **Client Secret**

## Step 5: Update Environment Variables

1. Open `backend/.env` file
2. Add these lines:

```bash
# YouTube API Configuration
YOUTUBE_CLIENT_ID=your_client_id_here
YOUTUBE_CLIENT_SECRET=your_client_secret_here
YOUTUBE_REDIRECT_URI=http://localhost:8000/youtube/oauth/callback
```

3. Replace `your_client_id_here` and `your_client_secret_here` with the credentials from Step 4

## Step 6: Install Dependencies

```bash
cd backend
pip install -r requirements.txt
```

## Step 7: Restart Backend Server

If your backend is running, restart it to load the new environment variables and dependencies:

```bash
# Stop the current server (Ctrl+C)
# Then restart:
python -m uvicorn app.main:app --reload
```

## Step 8: Connect YouTube Account

1. Open ChatterBox in your browser
2. Click **YouTube** in the sidebar
3. Click **Connect YouTube Account**
4. A popup window will open with Google's OAuth consent screen
5. Sign in with your Google account (if not already signed in)
6. Click **Allow** to grant permissions
7. The popup will close and you should see your channel connected!

## Using the YouTube Uploader

### From the Editor

1. Create or open a project in the Editor
2. After rendering your video, a button will appear to upload to YouTube
3. Click the upload button
4. Fill in the upload form:
   - **Title**: Video title (required, max 100 chars)
   - **Description**: Video description (max 5000 chars)
   - **Tags**: Add relevant tags (max 30)
   - **Category**: Select appropriate category
   - **Privacy**: Choose Private, Unlisted, or Public
   - **Made for Kids**: Check if applicable
5. Click **Upload to YouTube**
6. The video will be added to the upload queue

### Monitoring Uploads

1. Go to **YouTube** page in the sidebar
2. View your upload history with status:
   - **Queued**: Waiting to upload
   - **Uploading**: Currently uploading (shows progress %)
   - **Processing**: YouTube is processing
   - **Published**: Successfully uploaded
   - **Failed**: Upload failed (error message shown)
3. Click **View on YouTube** to see published videos

## Troubleshooting

### "OAuth failed" Error

**Solution**: Make sure you've completed Steps 3-4 correctly and restarted the backend server.

### "Not authenticated" Error

**Solution**: Go to YouTube settings and connect your account.

### Upload Stuck in "Queued"

**Solution**: Check backend terminal for errors. The queue processor may have stopped. Try restarting the backend.

### "Invalid credentials" Error

**Solution**: Double-check your Client ID and Client Secret in the `.env` file. Make sure there are no extra spaces or quotes.

### Quota Exceeded

YouTube limits:
- Default quota: 10,000 units/day
- Video upload costs: ~1,600 units each
- Allows approximately 6 uploads per day

**Solution**: Request a quota increase from Google Cloud Console or wait for the daily quota to reset.

## API Quota Management

To check your quota usage:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project
3. Go to **APIs & Services** → **Dashboard**  
4. Click on YouTube Data API v3
5. View quota usage under **Quotas**

To request a quota increase:

1. In the YouTube Data API v3 page, click **QUOTAS**
2. Find "Queries per day"
3. Click the pencil icon to request an increase
4. Fill out the quota increase request form

## Security Notes

- **Never share your Client Secret** publicly
- Add `.env` to `.gitignore` to prevent committing credentials
- OAuth tokens are stored locally in SQLite database
- For production, consider encrypting stored tokens
- Use environment-specific redirect URIs for different environments

## Support

If you encounter issues:
1. Check the backend terminal for error messages
2. Verify all environment variables are set correctly
3. Ensure YouTube Data API v3 is enabled
4. Check that redirect URI matches exactly (including http/https)

## Advanced Configuration

### Multiple Environments

For production deployment:

1. Create separate OAuth credentials with production redirect URI
2. Use environment variables:
   ```bash
   YOUTUBE_REDIRECT_URI=https://yourapp.com/youtube/oauth/callback
   ```

### Custom Default Settings

Edit `backend/.env`:

```bash
# Set default privacy (private, unlisted, public)
YOUTUBE_DEFAULT_PRIVACY=unlisted

# Set default category (22 = People & Blogs)
YOUTUBE_DEFAULT_CATEGORY=24
```

## Category IDs Reference

- 1: Film & Animation
- 2: Autos & Vehicles
- 10: Music
- 15: Pets & Animals
- 17: Sports  
- 20: Gaming
- 22: People & Blogs (default)
- 23: Comedy
- 24: Entertainment
- 25: News & Politics
- 26: Howto & Style
- 27: Education
- 28: Science & Technology

---

**Congratulations!** Your YouTube auto uploader is now configured and ready to use! 🎉
