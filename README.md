# Masjid App - React Native with Expo

A beautiful and comprehensive Islamic app built with React Native and Expo, featuring prayer times, Qibla direction, Quran reading, and more.

## Features

- 🕌 **Prayer Times** - Accurate prayer times based on location
- 🧭 **Qibla Direction** - Find the direction of the Kaaba
- 📖 **Quran** - Read and listen to the Holy Quran
- 📚 **Hadith** - Access authentic Hadith collections
- 📿 **Tasbih** - Digital Tasbih for Dhikr and counting
- 💝 **Donations** - Support Islamic causes and charities
- 👤 **Profile** - User profile and statistics
- ⚙️ **Settings** - Customizable app settings

## Tech Stack

- **React Native** - Cross-platform mobile development
- **Expo** - Development platform and tools
- **React Navigation** - Navigation library
- **Expo Linear Gradient** - Beautiful gradient backgrounds
- **Expo Vector Icons** - Icon library
- **React Native Vector Icons** - Additional icon support

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Expo CLI (`npm install -g @expo/cli`)
- Expo Go app on your mobile device (for testing)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd Masjidapp
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

4. Run on specific platforms:
```bash
# For Android
npm run android

# For iOS
npm run ios

# For Web
npm run web
```

## Project Structure

```
src/
├── components/          # Reusable components
├── navigation/          # Navigation configuration
│   └── AppNavigator.js # Main navigation setup
├── screens/            # App screens
│   ├── HomeScreen.js   # Main home screen
│   ├── ProfileScreen.js # User profile screen
│   ├── SettingsScreen.js # Settings screen
│   └── DetailsScreen.js # Feature details screen
└── utils/              # Utility functions
```

## Available Scripts

- `npm start` - Start the Expo development server
- `npm run android` - Run on Android device/emulator
- `npm run ios` - Run on iOS device/simulator
- `npm run web` - Run in web browser

## Features Overview

### Home Screen
- Beautiful gradient header
- Feature grid with Islamic app features
- Quick action buttons
- Modern card-based design

### Profile Screen
- User statistics and information
- Profile options and settings
- Activity tracking

### Settings Screen
- General app settings
- Prayer-specific settings
- Privacy and security options
- Toggle switches for quick settings

### Details Screen
- Feature-specific information
- Detailed feature descriptions
- Action buttons
- Statistics and ratings

## Customization

The app is designed to be easily customizable:

1. **Colors**: Update the color scheme in individual screen files
2. **Icons**: Replace icons using the Ionicons library
3. **Content**: Modify text and descriptions in screen files
4. **Layout**: Adjust styles in the StyleSheet objects

## Building for Production

To build the app for production:

1. **Android APK**:
```bash
expo build:android
```

2. **iOS IPA**:
```bash
expo build:ios
```

3. **Web**:
```bash
expo build:web
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions, please open an issue in the repository.

---

Made with ❤️ for the Muslim community
