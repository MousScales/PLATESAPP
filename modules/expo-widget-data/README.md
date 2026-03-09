# Expo Widget Data Module

Native Expo module for syncing app data to iOS widgets via shared UserDefaults.

## Overview

This module provides a bridge between React Native and iOS UserDefaults with app groups, allowing the app to share data with widget extensions.

## Usage

```javascript
import * as ExpoWidgetData from 'expo-widget-data';

// Update macro data
await ExpoWidgetData.setMacroData({
  todayCalories: 1850,
  todayProtein: 120,
  todayCarbs: 200,
  todayFat: 65,
  caloriesGoal: 2500,
  proteinGoal: 150,
  carbsGoal: 300,
  fatGoal: 80
});

// Update workout data
await ExpoWidgetData.setWorkoutData({
  workoutsToday: 1,
  totalWorkouts: 45,
  totalHours: 120,
  thisWeekHours: 8.5
});
```

## Methods

### `setMacroData(data)`
Updates macro data in shared UserDefaults and reloads the PlatesMacroWidget timeline.

**Parameters:**
- `data.todayCalories` (number) - Today's calories consumed
- `data.todayProtein` (number) - Today's protein in grams
- `data.todayCarbs` (number) - Today's carbs in grams
- `data.todayFat` (number) - Today's fat in grams
- `data.caloriesGoal` (number) - Daily calorie goal
- `data.proteinGoal` (number) - Daily protein goal in grams
- `data.carbsGoal` (number) - Daily carbs goal in grams
- `data.fatGoal` (number) - Daily fat goal in grams

### `setWorkoutData(data)`
Updates workout statistics in shared UserDefaults and reloads the PlatesWorkoutWidget timeline.

**Parameters:**
- `data.workoutsToday` (number) - Number of workouts completed today
- `data.totalWorkouts` (number) - Total number of workouts
- `data.totalHours` (number) - Total workout hours
- `data.thisWeekHours` (number) - Hours worked out this week

## App Group

This module uses the app group: `group.com.digaifounder.plates`

Make sure this app group is configured in:
1. Your main app target's capabilities
2. All widget extension targets' capabilities

## Requirements

- iOS 14.0+
- Expo SDK 54+
- App Groups capability configured in Xcode

