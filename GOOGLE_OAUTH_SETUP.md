
# Google OAuth setup (Continue with Google)

1. Open [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services** → **Credentials**.
2. Create **OAuth client ID** → Application type: **Web application**.
3. Add **Authorized redirect URIs** (all URLs you use locally):

   ```
   http://localhost:3000/api/auth/google/callback
   http://127.0.0.1:3000/api/auth/google/callback
   http://YOUR_LAN_IP:3000/api/auth/google/callback
   ```

   Example for this machine on the network:

   ```
   http://10.192.107.93:3000/api/auth/google/callback
   ```

4. Copy **Client ID** and **Client secret** into `.env.local`:

   ```
   GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-client-secret
   ```

5. Restart the dev server: `npm run dev`

**Note:** `GOOGLE_CLIENT_SECRET` must be from Google — not your Resend email key.

The app uses the **current browser host** for the OAuth redirect, so you do not need to change `NEXT_PUBLIC_APP_URL` when switching between localhost and LAN IP — but each URL must be listed in Google Console.
