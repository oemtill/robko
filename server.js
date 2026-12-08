import express from "express";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "10kb" }));
app.use(express.static("public"));

async function robloxFetch(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Accept": "application/json",
      "User-Agent": "RobloxTrackerDemo/1.0",
      ...(options.headers || {})
    },
    signal: AbortSignal.timeout(10000)
  });

  if (!response.ok) {
    const error = new Error(`Roblox returned HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

app.post("/api/lookup", async (req, res) => {
  const username = String(req.body?.username || "").trim();

  if (!username || username.length > 20 || !/^[A-Za-z0-9_]+$/.test(username)) {
    return res.status(400).json({
      error: "Enter a Roblox username using letters, numbers, or underscores."
    });
  }

  try {
    // Resolve the exact username to a Roblox user ID.
    const lookup = await robloxFetch(
      "https://users.roblox.com/v1/usernames/users",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usernames: [username],
          excludeBannedUsers: false
        })
      }
    );

    const user = lookup.data?.find(
      item => item.name?.toLowerCase() === username.toLowerCase()
    );

    if (!user) {
      return res.status(404).json({
        error: "No exact username match was returned by Roblox."
      });
    }

    const userId = user.id;

    const [thumbnailResult, presenceResult] = await Promise.allSettled([
      robloxFetch(
        `https://thumbnails.roblox.com/v1/users/avatar?userIds=${userId}&size=420x420&format=Png&isCircular=false`
      ),
      robloxFetch(
        "https://presence.roblox.com/v1/presence/users",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userIds: [userId] })
        }
      )
    ]);

    const thumbnail =
      thumbnailResult.status === "fulfilled"
        ? thumbnailResult.value.data?.[0]?.imageUrl || null
        : null;

    const presence =
      presenceResult.status === "fulfilled"
        ? presenceResult.value.userPresences?.[0] || null
        : null;

    let gameName = null;
    if (presence?.userPresenceType === 2 && presence.universeId) {
      try {
        const games = await robloxFetch(
          `https://games.roblox.com/v1/games?universeIds=${encodeURIComponent(presence.universeId)}`
        );
        gameName = games.data?.[0]?.name || null;
      } catch {
        // Presence can still be shown if the experience name is unavailable.
      }
    }

    res.json({
      id: userId,
      username: user.name,
      displayName: user.displayName,
      profileUrl: `https://www.roblox.com/users/${userId}/profile`,
      avatarUrl: thumbnail,
      presenceAvailable: presenceResult.status === "fulfilled",
      presenceType: presence?.userPresenceType ?? null,
      gameName
    });
  } catch (error) {
    console.error("Roblox lookup failed:", error.message);
    res.status(502).json({
      error: "Roblox couldn't be reached right now. Please try again later."
    });
  }
});

app.listen(PORT, () => {
  console.log(`Roblox Tracker running at http://localhost:${PORT}`);
});
