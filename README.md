# Plates

### Fitness Tracking, Data Analytics & Mobile Application Engineering

**React Native · JavaScript · Firebase · API Integration · Data Analytics · State Management**

Plates is a cross-platform fitness application designed to bring workout tracking, nutrition management, progress analytics, and social features into a unified mobile experience.

The project demonstrates the development of a data-driven application that integrates multiple external services, manages shared application state, and transforms user-generated fitness data into accessible insights.

## Engineering Highlights

### Data Management & Analytics

- Implemented application workflows for recording and retrieving workout history, exercises, and nutrition entries.
- Developed interfaces for visualizing fitness progress, training activity, and personal goals.
- Integrated food database services to retrieve and present nutritional information.
- Organized data across multiple application features, including workouts, nutrition, profiles, and analytics.

**Relevant concepts:** Data Processing, Data Modeling, API Integration, Analytics, Data Visualization

### Application Architecture & State Management

- Built a modular React Native application using reusable components, screens, services, and shared context providers.
- Organized application state across authentication, workout management, subscriptions, and user preferences.
- Integrated navigation across interconnected fitness, nutrition, and social workflows.
- Separated user interface components from service integrations and shared application logic.

**Relevant concepts:** Software Architecture, Modular Design, State Management, Separation of Concerns

### Backend & Systems Integration

- Integrated Firebase services and Cloud Functions into the application.
- Connected external nutrition data sources to application workflows.
- Incorporated Apple HealthKit for native health-data integration.
- Integrated RevenueCat for subscription management.
- Used Expo native modules for camera access, notifications, and other device functionality.

**Relevant concepts:** Backend Integration, Cloud Functions, Asynchronous Operations, Third-Party APIs, Native Modules

## Core Features

| Feature | Technical Focus |
|---|---|
| Workout Tracking | Structured exercise logging and history management |
| Routine Builder | Workout configuration and reusable routines |
| Nutrition Tracking | Food database integration and meal logging |
| Progress Analytics | Historical data presentation and progress visualization |
| Social Features | User profiles, workout sharing, and follower relationships |
| Apple HealthKit | Native platform and health-data integration |
| Subscription Management | RevenueCat SDK integration |
| Notifications | Expo notifications and Firebase-related workflows |

## Technology Stack

| Category | Technologies |
|---|---|
| Programming | JavaScript |
| Frameworks | React Native, React, Expo SDK 54 |
| Backend | Firebase, Firebase Cloud Functions |
| Navigation | React Navigation |
| State Management | React Context API |
| External Integrations | Apple HealthKit, RevenueCat, Food Database APIs |
| Native Capabilities | Expo Camera, Image Picker, Location, Notifications |
| Build Tooling | Expo Application Services (EAS), npm |

## Repository Architecture

```text
PlatesApp/
├── App.js
├── index.js
├── src/
│   ├── components/       # Reusable interface components
│   ├── config/           # Application configuration
│   ├── context/          # Shared state and providers
│   ├── data/             # Application data resources
│   ├── navigation/       # Navigation structure
│   ├── screens/          # Application screens
│   ├── services/         # External service integrations
│   └── utils/            # Shared utilities
├── functions/            # Firebase Cloud Functions
├── package.json
└── firebase.json
```

The codebase separates interface components, application state, navigation, and service integrations to support maintainable development.

## Getting Started

### Prerequisites

- Node.js and npm
- Xcode for iOS native builds or Android Studio for Android native builds
- Required Firebase and external API credentials

### Installation

```bash
git clone https://github.com/MousScales/PlatesApp.git
cd PlatesApp
npm install
```

Review `.env.example` and the setup documentation before configuring external services.

### Development

```bash
npm start
```

Run a native development build:

```bash
npm run ios
# or
npm run android
```

Native functionality such as HealthKit and RevenueCat may require a development build rather than Expo Go.

### Build Commands

| Command | Description |
|---|---|
| `npm run build:dev` | EAS development build |
| `npm run build:preview` | EAS preview build |
| `npm run build:prod` | EAS production build |

## Technical Documentation

- [Firebase Configuration](FIREBASE_SETUP.md)
- [Food API Integration](API_SETUP_GUIDE.md)
- [Build Instructions](BUILD_INSTRUCTIONS.md)
- [Notification Deployment](DEPLOY_NOTIFICATION_FUNCTION.md)

## Engineering Focus

Plates demonstrates practical experience with several areas of software development relevant to data-intensive applications:

- **Data-oriented programming:** Working with structured workout, nutrition, and user information.
- **Application state management:** Coordinating data and behavior across multiple application features.
- **API integration:** Connecting external services to application workflows.
- **Software architecture:** Organizing reusable components and maintaining separation between application layers.
- **Systems integration:** Combining cloud services, native device capabilities, and third-party SDKs.

These engineering foundations are transferable to more computationally intensive systems, including financial technology and quantitative software development.

## Author

**Moustapha Gueye**

Computer & Data Science Student | Aspiring Quantitative Developer

[GitHub](https://github.com/MousScales) · [Portfolio](https://mousholdings.com)

---

*Built with an emphasis on data-driven functionality, modular software architecture, and practical systems integration.*
