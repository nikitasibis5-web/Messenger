# Pigeon Mail — LiveKit setup

The API now has a protected token endpoint at `POST /api/calls/livekit-token`.
It derives the caller identity from the verified Pigeon Mail session and only accepts a registered peer UID. The LiveKit API secret is never sent to the browser.

Set these variables in the existing Railway API service:
- `LIVEKIT_URL=wss://sibkuty-zgcij8vn.livekit.cloud`
- `LIVEKIT_API_KEY=<project API key>`
- `LIVEKIT_API_SECRET=<project API secret>`

Do not commit secrets or paste them into chat. The endpoint returns 503 until the three variables are configured.

The settings page includes a server-verified admin status check for the primary admin phone. The API checks the phone stored in `cf_auth_users` and confirms that the matching account directory record belongs to the same authenticated UID. A client-side phone string alone cannot grant admin access.

The current PeerJS call UI remains unchanged as a fallback. This is the server/token foundation only; the LiveKit invite, accept, room connection, media rendering, and end-call UI still need a separate integration and two-device test before replacing PeerJS.
