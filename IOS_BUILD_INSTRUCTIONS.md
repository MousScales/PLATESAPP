# iOS App Store Build Instructions

## Prerequisites
1. Make sure you're logged into your Expo account:
   ```bash
   eas login
   ```

2. Make sure you're logged into your Apple Developer account:
   ```bash
   eas device:create
   ```

## Building for iOS App Store

### Step 1: Build the iOS App
Run the following command to create an iOS App Store build:

```bash
eas build --platform ios --profile production
```

This will:
- Create a production build optimized for the App Store
- Automatically increment the build number (currently at 4, will become 5)
- Generate an `.ipa` file ready for App Store submission

### Step 2: Monitor the Build
- The build will run on Expo's servers (usually takes 15-30 minutes)
- You'll get a URL to track the build progress
- You'll receive an email when the build is complete

### Step 3: Submit to App Store
Once the build is complete, you can submit it directly to the App Store:

```bash
eas submit --platform ios --latest
```

Or manually:
1. Download the `.ipa` file from the EAS build dashboard
2. Use Transporter app or Xcode to upload to App Store Connect
3. Complete the submission process in App Store Connect

## Current App Configuration
- **Bundle Identifier**: `com.digaifounder.plates`
- **Version**: `1.0.4`
- **Build Number**: `4` (will auto-increment to `5` on next build)
- **App Name**: Plates

## Important Notes
- Make sure your Apple Developer account is active and has App Store Connect access
- Ensure your app's privacy policy and terms are ready
- Review all app metadata in App Store Connect before submission
- The build will automatically use the latest code from your repository

## Troubleshooting
If you encounter issues:
1. Check your Apple Developer account status
2. Verify your bundle identifier matches your App Store Connect app
3. Ensure all required app icons and screenshots are uploaded
4. Review the build logs in the EAS dashboard for specific errors



