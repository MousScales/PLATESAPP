# How to Find Your Apple Team ID

The `appleTeamId` is required for the `@bacons/apple-targets` plugin. Here are several ways to find it:

## Method 1: Apple Developer Website (Easiest)

1. Go to [Apple Developer](https://developer.apple.com/)
2. Sign in with your Apple ID
3. Click on **Account** in the top menu
4. Click on **Membership** in the sidebar
5. Your **Team ID** is displayed at the top (it's a 10-character string like `ABC123DEFG`)

## Method 2: Xcode (If you have the project open)

1. Open your project in Xcode
2. Select your project in the navigator (top item)
3. Select your app target
4. Go to the **Signing & Capabilities** tab
5. Look at the **Team** dropdown - your Team ID is shown in parentheses next to your team name
   - Example: "Your Name (ABC123DEFG)"

## Method 3: From an Existing iOS Project

If you've built the app before, you can find it in:
- `ios/YourApp.xcodeproj/project.pbxproj` - Search for `DEVELOPMENT_TEAM`
- Or check your EAS build configuration if you use EAS Build

## Method 4: Terminal Command (If you have Xcode Command Line Tools)

```bash
security find-identity -v -p codesigning
```

Look for your development certificate - the Team ID is usually visible in the certificate details.

## After Finding Your Team ID

1. Open `app.json`
2. Find the `ios` section
3. Replace `"appleTeamId": "YOUR_TEAM_ID_HERE"` with your actual Team ID
4. Example: `"appleTeamId": "ABC123DEFG"`

## Important Notes

- The Team ID is a 10-character alphanumeric string
- It's the same for all apps under your Apple Developer account
- If you're part of multiple teams, make sure you use the correct one
- The Team ID is required for code signing iOS apps and extensions (like widgets)

