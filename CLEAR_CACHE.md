# How to Clear Browser Cache in Brave

## Quick Method (Keyboard Shortcut)

1. **Windows/Linux**: Press `Ctrl + Shift + Delete`
2. **Mac**: Press `Cmd + Shift + Delete`

This opens the Clear browsing data dialog.

## Step-by-Step Method

1. Click the **Brave menu** (three horizontal lines) in the top-right corner
2. Select **Settings**
3. Go to **Privacy and security** → **Clear browsing data**
4. Or use the direct link: `brave://settings/clearBrowserData`

## What to Clear

For development/testing, select:
- ✅ **Cached images and files** (most important)
- ✅ **Cookies and other site data** (if needed)
- ✅ **Hosted app data** (if needed)

**Time range**: Select **"All time"** or **"Last hour"**

Click **"Clear data"**

## Hard Refresh (Faster Method)

Instead of clearing all cache, you can do a hard refresh on the current page:

- **Windows/Linux**: `Ctrl + Shift + R` or `Ctrl + F5`
- **Mac**: `Cmd + Shift + R`

This reloads the page and bypasses cache for that specific page.

## Developer Tools Method

1. Open Developer Tools: `F12` or `Ctrl+Shift+I` (Windows) / `Cmd+Option+I` (Mac)
2. Right-click the **refresh button** in the browser
3. Select **"Empty Cache and Hard Reload"**

## Brave-Specific: Shields

Brave's Shields might also cache content. To disable temporarily:

1. Click the **Brave Shields icon** (lion icon) in the address bar
2. Toggle **Shields** off for the site
3. Refresh the page

## Server-Side Fix

The server has been updated to send `no-cache` headers for HTML pages, so new visits should always get fresh content. However, you may still need to clear your existing cache once.

