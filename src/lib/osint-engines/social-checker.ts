import type { SocialResult } from "@/lib/types";

const TIMEOUT = parseInt(process.env.SCAN_TIMEOUT || "30000", 10);

interface PlatformConfig {
  name: string;
  urlTemplate: string;
  checkMethod: "status" | "api" | "content";
  apiUrl?: string;
  icon: string;
}

const PLATFORMS: PlatformConfig[] = [
  {
    name: "GitHub",
    urlTemplate: "https://github.com/{username}",
    checkMethod: "api",
    apiUrl: "https://api.github.com/users/{username}",
    icon: "github",
  },
  {
    name: "Reddit",
    urlTemplate: "https://www.reddit.com/user/{username}",
    checkMethod: "api",
    apiUrl: "https://www.reddit.com/user/{username}/about.json",
    icon: "message-circle",
  },
  {
    name: "Twitter/X",
    urlTemplate: "https://x.com/{username}",
    checkMethod: "status",
    icon: "twitter",
  },
  {
    name: "Instagram",
    urlTemplate: "https://www.instagram.com/{username}/",
    checkMethod: "status",
    icon: "instagram",
  },
  {
    name: "TikTok",
    urlTemplate: "https://www.tiktok.com/@{username}",
    checkMethod: "status",
    icon: "music",
  },
  {
    name: "LinkedIn",
    urlTemplate: "https://www.linkedin.com/in/{username}",
    checkMethod: "status",
    icon: "linkedin",
  },
  {
    name: "Pinterest",
    urlTemplate: "https://www.pinterest.com/{username}/",
    checkMethod: "status",
    icon: "image",
  },
  {
    name: "Medium",
    urlTemplate: "https://medium.com/@{username}",
    checkMethod: "status",
    icon: "book-open",
  },
  {
    name: "Dev.to",
    urlTemplate: "https://dev.to/{username}",
    checkMethod: "status",
    icon: "code",
  },
  {
    name: "Keybase",
    urlTemplate: "https://keybase.io/{username}",
    checkMethod: "status",
    icon: "key",
  },
  {
    name: "Gravatar",
    urlTemplate: "https://gravatar.com/{username}",
    checkMethod: "status",
    icon: "user",
  },
  {
    name: "Steam",
    urlTemplate: "https://steamcommunity.com/id/{username}",
    checkMethod: "status",
    icon: "gamepad-2",
  },
  {
    name: "HackerNews",
    urlTemplate: "https://news.ycombinator.com/user?id={username}",
    checkMethod: "api",
    apiUrl: "https://hacker-news.firebaseio.com/v0/user/{username}.json",
    icon: "newspaper",
  },
  {
    name: "Mastodon (mastodon.social)",
    urlTemplate: "https://mastodon.social/@{username}",
    checkMethod: "status",
    icon: "at-sign",
  },
];

async function fetchWithTimeout(url: string, timeout: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "OSINT-Scanner/1.0 (Educational Tool)",
        Accept: "application/json, text/html",
      },
      redirect: "follow",
    });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

async function checkGitHub(username: string): Promise<SocialResult> {
  const url = `https://api.github.com/users/${username}`;
  const profileUrl = `https://github.com/${username}`;
  try {
    const res = await fetchWithTimeout(url, TIMEOUT);
    if (res.ok) {
      const data = await res.json();
      return {
        platform: "GitHub",
        url: profileUrl,
        exists: true,
        profileData: {
          displayName: data.name || data.login,
          bio: data.bio,
          avatar: data.avatar_url,
          followers: data.followers,
          joinDate: data.created_at,
          publicRepos: data.public_repos,
        },
        confidence: "high",
        icon: "github",
      };
    }
    return { platform: "GitHub", url: profileUrl, exists: false, confidence: "high", icon: "github" };
  } catch {
    return { platform: "GitHub", url: profileUrl, exists: false, confidence: "low", icon: "github" };
  }
}

async function checkReddit(username: string): Promise<SocialResult> {
  const url = `https://www.reddit.com/user/${username}/about.json`;
  const profileUrl = `https://www.reddit.com/user/${username}`;
  try {
    const res = await fetchWithTimeout(url, TIMEOUT);
    if (res.ok) {
      const json = await res.json();
      const data = json.data;
      return {
        platform: "Reddit",
        url: profileUrl,
        exists: true,
        profileData: {
          displayName: data?.subreddit?.title || data?.name,
          bio: data?.subreddit?.public_description,
          avatar: data?.icon_img?.split("?")[0],
          joinDate: data?.created_utc
            ? new Date(data.created_utc * 1000).toISOString()
            : undefined,
        },
        confidence: "high",
        icon: "message-circle",
      };
    }
    return { platform: "Reddit", url: profileUrl, exists: false, confidence: "high", icon: "message-circle" };
  } catch {
    return { platform: "Reddit", url: profileUrl, exists: false, confidence: "low", icon: "message-circle" };
  }
}

async function checkHackerNews(username: string): Promise<SocialResult> {
  const url = `https://hacker-news.firebaseio.com/v0/user/${username}.json`;
  const profileUrl = `https://news.ycombinator.com/user?id=${username}`;
  try {
    const res = await fetchWithTimeout(url, TIMEOUT);
    if (res.ok) {
      const data = await res.json();
      if (data) {
        return {
          platform: "HackerNews",
          url: profileUrl,
          exists: true,
          profileData: {
            displayName: data.id,
            bio: data.about,
            joinDate: data.created
              ? new Date(data.created * 1000).toISOString()
              : undefined,
          },
          confidence: "high",
          icon: "newspaper",
        };
      }
    }
    return { platform: "HackerNews", url: profileUrl, exists: false, confidence: "high", icon: "newspaper" };
  } catch {
    return { platform: "HackerNews", url: profileUrl, exists: false, confidence: "low", icon: "newspaper" };
  }
}

async function checkGenericPlatform(platform: PlatformConfig, username: string): Promise<SocialResult> {
  const url = platform.urlTemplate.replace("{username}", username);
  try {
    const res = await fetchWithTimeout(url, TIMEOUT);
    const exists = res.ok && res.status === 200;
    return {
      platform: platform.name,
      url,
      exists,
      confidence: exists ? "medium" : "medium",
      icon: platform.icon,
    };
  } catch {
    return {
      platform: platform.name,
      url,
      exists: false,
      confidence: "low",
      icon: platform.icon,
    };
  }
}

export async function checkSocialProfiles(
  username: string,
  depth: "quick" | "standard" | "deep" = "standard"
): Promise<SocialResult[]> {
  const platformLimit = depth === "quick" ? 5 : depth === "standard" ? 10 : PLATFORMS.length;
  const platformsToCheck = PLATFORMS.slice(0, platformLimit);

  const promises = platformsToCheck.map((platform) => {
    switch (platform.name) {
      case "GitHub":
        return checkGitHub(username);
      case "Reddit":
        return checkReddit(username);
      case "HackerNews":
        return checkHackerNews(username);
      default:
        return checkGenericPlatform(platform, username);
    }
  });

  const results = await Promise.allSettled(promises);
  return results
    .filter((r): r is PromiseFulfilledResult<SocialResult> => r.status === "fulfilled")
    .map((r) => r.value);
}
