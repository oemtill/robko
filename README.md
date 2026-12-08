# Roblox Tracker

A small Node.js + Express website for exact Roblox username lookup, avatar thumbnails,
and Roblox presence information when the relevant Roblox endpoints return it.

## Run locally

1. Install Node.js 18 or newer.
2. Open a terminal in this folder.
3. Run `npm install`.
4. Run `npm start`.
5. Open `http://localhost:3000`.

## Deploy

Deploy this folder to a Node.js hosting provider that supports Express. Set the start
command to `npm start`. The host must allow outbound HTTPS requests to Roblox domains.

## Notes

- No Roblox login, password, `.ROBLOSECURITY` cookie, or API key is required by this demo.
- Presence may be unavailable, hidden, or temporarily rate-limited by Roblox.
- The app does not try to bypass privacy settings.
- This is a starter project, not an official Roblox product.
