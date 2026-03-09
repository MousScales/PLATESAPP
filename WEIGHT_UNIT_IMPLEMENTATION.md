# Weight Unit Implementation Guide

## Overview
The app now supports both lbs and kg weight units. Users can switch between units in Settings, and all gym screens will display weights in their preferred unit.

## Implementation

### 1. Weight Unit Context (`src/context/WeightUnitContext.js`)
- Provides global access to weight unit preference
- Stores preference in Firebase under `settings.weightUnit`
- Provides conversion functions:
  - `convertToDisplayUnit(weight, fromUnit)` - Convert to user's preferred unit
  - `convertToStorageUnit(weight)` - Convert from user's unit to storage (always lbs)
  - `formatWeight(weight, fromUnit, decimals)` - Format with unit label
  - `lbsToKg(lbs)` - Direct conversion
  - `kgToLbs(kg)` - Direct conversion

### 2. Storage Convention
**All weights are stored in lbs in Firebase**
- When saving: Convert from display unit to lbs
- When loading: Convert from lbs to display unit

### 3. Screens to Update

#### Already Updated:
- ✅ `SettingsScreen.js` - Weight unit switcher

#### Need to Update:
- ⏳ `ActiveWorkoutScreen.js` - Display weight in sets (line 1269)
- ⏳ `WorkoutHistoryScreen.js` - Display "LBS" header and weight values (lines 132, 155)
- ⏳ `RoutineDetailScreen.js` - Display weight in routine preview (line 288)
- ⏳ `CalendarScreen.js` - Display volume in lbs (line 491)
- ⏳ `RoutinePreviewScreen.js` - Display weight in routine preview
- ⏳ `ProfileScreen.js` - Display workout stats/volume
- ⏳ `ExerciseDetailScreen.js` - Display exercise history weights
- ⏳ `RoutineBuilderScreen.js` - Weight input for sets
- ⏳ `OnboardingGoalsScreen.js` - Weight/goal weight inputs
- ⏳ `GoalsSettingScreen.js` - Weight/goal weight inputs
- ⏳ `EditProfileScreen.js` - User weight display/edit

### 4. How to Update a Screen

```javascript
// 1. Import the hook
import { useWeightUnit } from '../context/WeightUnitContext';

// 2. Use the hook in your component
const { weightUnit, formatWeight, convertToDisplayUnit, convertToStorageUnit } = useWeightUnit();

// 3. Display weight
// If weight is stored in lbs:
<Text>{formatWeight(set.weight, 'lbs', 1)}</Text>
// Output: "135.0 lbs" or "61.2 kg"

// 4. Save weight (convert from display to storage)
const weightToSave = convertToStorageUnit(userInputWeight);
await saveToFirebase({ weight: weightToSave });

// 5. Load weight (convert from storage to display)
const displayWeight = convertToDisplayUnit(firebaseWeight, 'lbs');
setWeight(displayWeight.toFixed(1));

// 6. Update headers/labels
<Text>{weightUnit.toUpperCase()}</Text>
// Output: "LBS" or "KG"
```

### 5. Conversion Formula
- lbs to kg: `lbs * 0.453592`
- kg to lbs: `kg * 2.20462`

### 6. Testing Checklist
- [ ] Switch to kg in Settings
- [ ] Start a workout - verify weights display in kg
- [ ] Enter weight in kg - verify it saves correctly
- [ ] View workout history - verify weights show in kg
- [ ] Switch back to lbs - verify all weights convert back
- [ ] Create new routine - verify weight inputs work in both units
- [ ] View calendar workouts - verify volume shows in correct unit

