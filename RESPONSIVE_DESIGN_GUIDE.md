# Responsive Design Guide

This guide explains how to use the responsive design system implemented in the Plates app to ensure compatibility across different screen sizes.

## Overview

The responsive design system provides utilities and components that automatically adapt to different screen sizes, ensuring that the app looks great on small phones, medium phones, and large phones/tablets.

## Screen Size Categories

The system categorizes screens into three sizes:

- **Small**: < 375px width (iPhone SE, older phones)
- **Medium**: 375px - 414px width (iPhone 12, most modern phones)
- **Large**: > 414px width (iPhone 12 Pro Max, tablets)

## Core Utilities

### 1. Responsive Dimensions

```javascript
import { getResponsiveDimensions } from '../utils/responsive';

const dimensions = getResponsiveDimensions();

// Access responsive values
dimensions.padding.md        // Responsive padding
dimensions.fontSize.lg       // Responsive font size
dimensions.iconSize.md       // Responsive icon size
dimensions.buttonHeight.md   // Responsive button height
```

### 2. Responsive Functions

```javascript
import { RESPONSIVE } from '../utils/responsive';

// Responsive width calculation
const width = RESPONSIVE.width(100); // Scales based on screen size

// Responsive height calculation
const height = RESPONSIVE.height(50); // Scales based on screen size

// Responsive font size
const fontSize = RESPONSIVE.fontSize(16); // Scales with minimum/maximum limits

// Responsive padding
const padding = RESPONSIVE.padding(20); // Scales proportionally

// Responsive border radius
const borderRadius = RESPONSIVE.borderRadius(12); // Scales proportionally
```

### 3. Responsive Style Helpers

```javascript
import { responsiveStyles } from '../utils/responsiveStyles';

// Use pre-built responsive styles
const styles = StyleSheet.create({
  container: responsiveStyles.container,
  header: responsiveStyles.header,
  button: responsiveStyles.primaryButton,
  text: responsiveStyles.title,
});
```

## Usage Examples

### 1. Basic Component with Responsive Design

```javascript
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { RESPONSIVE, getResponsiveDimensions } from '../utils/responsive';

const MyComponent = () => {
  const dimensions = getResponsiveDimensions();
  
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Responsive Title</Text>
      <Text style={styles.subtitle}>This scales with screen size</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: dimensions.padding.md,
    margin: dimensions.padding.sm,
  },
  title: {
    fontSize: dimensions.fontSize.xl,
    fontWeight: RESPONSIVE.fontWeight('700'),
    color: '#000000',
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.xl),
  },
  subtitle: {
    fontSize: dimensions.fontSize.md,
    color: '#8E8E93',
    marginTop: dimensions.padding.sm,
  },
});
```

### 2. Responsive Input Component

```javascript
import { RESPONSIVE } from '../utils/responsive';

const styles = StyleSheet.create({
  input: {
    ...RESPONSIVE.input({
      backgroundColor: '#F2F2F7',
      borderWidth: 1,
      borderColor: '#E5E5EA',
      color: '#000000',
    }),
  },
});
```

### 3. Responsive Button Component

```javascript
const styles = StyleSheet.create({
  button: {
    ...RESPONSIVE.button({
      backgroundColor: '#007AFF',
      alignItems: 'center',
      justifyContent: 'center',
    }),
  },
  buttonText: {
    fontSize: dimensions.fontSize.lg,
    fontWeight: RESPONSIVE.fontWeight('600'),
    color: '#FFFFFF',
  },
});
```

### 4. Responsive Card Component

```javascript
const styles = StyleSheet.create({
  card: {
    ...RESPONSIVE.card({
      backgroundColor: '#FFFFFF',
      ...RESPONSIVE.shadow(),
    }),
  },
});
```

### 5. Responsive Modal Component

```javascript
const styles = StyleSheet.create({
  modal: {
    ...RESPONSIVE.modal({
      backgroundColor: '#FFFFFF',
      width: '100%',
      maxHeight: '80%',
    }),
  },
});
```

### 6. Responsive Camera Overlay

```javascript
const styles = StyleSheet.create({
  cameraOverlay: {
    ...RESPONSIVE.cameraOverlay({
      borderColor: '#FFFFFF',
      borderWidth: 4,
      backgroundColor: 'transparent',
    }),
  },
});
```

## Pre-built Responsive Styles

The system includes pre-built responsive styles for common components:

### Container Styles
```javascript
import { containerStyles } from '../utils/responsiveStyles';

// Available styles:
containerStyles.container      // Basic container
containerStyles.safeContainer // Container with safe area
containerStyles.scrollContainer // Scrollable container
```

### Button Styles
```javascript
import { buttonStyles } from '../utils/responsiveStyles';

// Available styles:
buttonStyles.primaryButton     // Primary button
buttonStyles.primaryButtonText // Primary button text
buttonStyles.secondaryButton   // Secondary button
buttonStyles.secondaryButtonText // Secondary button text
```

### Text Styles
```javascript
import { textStyles } from '../utils/responsiveStyles';

// Available styles:
textStyles.title      // Large title
textStyles.subtitle   // Subtitle
textStyles.body       // Body text
textStyles.caption    // Caption text
```

### Input Styles
```javascript
import { inputStyles } from '../utils/responsiveStyles';

// Available styles:
inputStyles.input     // Text input
inputStyles.inputLabel // Input label
```

### Card Styles
```javascript
import { cardStyles } from '../utils/responsiveStyles';

// Available styles:
cardStyles.card         // Card container
cardStyles.cardHeader   // Card header
cardStyles.cardTitle    // Card title
cardStyles.cardSubtitle // Card subtitle
```

## Screen Size Specific Adjustments

The system automatically applies different adjustments based on screen size:

### Small Screens (< 375px)
- Reduced padding and margins (90% of base)
- Slightly smaller font sizes (95% of base)
- More compact layouts
- Better line height for readability

### Medium Screens (375px - 414px)
- Standard sizing (100% of base)
- Optimal spacing and typography

### Large Screens (> 414px)
- Increased padding and margins (110% of base)
- More generous spacing
- Enhanced shadows and borders

## Best Practices

### 1. Use Responsive Dimensions
Always use `getResponsiveDimensions()` instead of hardcoded values:

```javascript
// ❌ Don't do this
padding: 20,
fontSize: 16,

// ✅ Do this
padding: dimensions.padding.md,
fontSize: dimensions.fontSize.md,
```

### 2. Use Responsive Functions
Use `RESPONSIVE` functions for calculations:

```javascript
// ❌ Don't do this
width: 100,
height: 50,

// ✅ Do this
width: RESPONSIVE.width(100),
height: RESPONSIVE.height(50),
```

### 3. Use Pre-built Styles
Leverage pre-built responsive styles when possible:

```javascript
// ❌ Don't recreate common styles
const styles = StyleSheet.create({
  button: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 12,
    // ... more properties
  },
});

// ✅ Use pre-built styles
const styles = StyleSheet.create({
  button: responsiveStyles.primaryButton,
});
```

### 4. Test on Different Screen Sizes
Always test your components on different screen sizes to ensure they look good:

- Small: iPhone SE (375x667)
- Medium: iPhone 12 (390x844)
- Large: iPhone 12 Pro Max (428x926)

### 5. Use Flexbox for Layouts
Prefer flexbox over fixed dimensions for responsive layouts:

```javascript
// ✅ Good - uses flexbox
const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});

// ❌ Avoid - fixed dimensions
const styles = StyleSheet.create({
  container: {
    width: 300,
    height: 200,
  },
});
```

### 6. Handle Text Overflow
Ensure text doesn't overflow on smaller screens:

```javascript
const styles = StyleSheet.create({
  text: {
    fontSize: dimensions.fontSize.md,
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.md),
    flexWrap: 'wrap',
    numberOfLines: 0, // Allow multiple lines
  },
});
```

## Migration Guide

To migrate existing components to use responsive design:

1. **Import the utilities**:
   ```javascript
   import { RESPONSIVE, getResponsiveDimensions } from '../utils/responsive';
   import { responsiveStyles } from '../utils/responsiveStyles';
   ```

2. **Replace hardcoded values**:
   ```javascript
   // Before
   padding: 20,
   fontSize: 16,
   
   // After
   padding: dimensions.padding.md,
   fontSize: dimensions.fontSize.md,
   ```

3. **Use responsive functions**:
   ```javascript
   // Before
   width: 100,
   height: 50,
   
   // After
   width: RESPONSIVE.width(100),
   height: RESPONSIVE.height(50),
   ```

4. **Replace common patterns**:
   ```javascript
   // Before
   const styles = StyleSheet.create({
     button: {
       backgroundColor: '#007AFF',
       padding: 16,
       borderRadius: 12,
       // ... more properties
     },
   });
   
   // After
   const styles = StyleSheet.create({
     button: responsiveStyles.primaryButton,
   });
   ```

## Troubleshooting

### Common Issues

1. **Text getting cut off on small screens**:
   - Use `flexWrap: 'wrap'` and `numberOfLines: 0`
   - Check line height with `RESPONSIVE.lineHeight()`

2. **Buttons too small on large screens**:
   - Use `dimensions.buttonHeight` instead of fixed heights
   - Ensure minimum touch target size (44px)

3. **Images not scaling properly**:
   - Use `RESPONSIVE.width()` and `RESPONSIVE.height()`
   - Consider using `resizeMode: 'contain'`

4. **Camera overlays not positioned correctly**:
   - Use `RESPONSIVE.cameraOverlay()` for overlay dimensions
   - Test on different screen sizes

### Debug Tips

1. **Log screen dimensions**:
   ```javascript
   console.log('Screen size:', dimensions.screenSize);
   console.log('Screen width:', dimensions.screenWidth);
   console.log('Screen height:', dimensions.screenHeight);
   ```

2. **Test responsive values**:
   ```javascript
   console.log('Responsive width 100:', RESPONSIVE.width(100));
   console.log('Responsive font size 16:', RESPONSIVE.fontSize(16));
   ```

3. **Check pre-built styles**:
   ```javascript
   console.log('Button height:', dimensions.buttonHeight.md);
   console.log('Padding medium:', dimensions.padding.md);
   ```

## Conclusion

The responsive design system ensures that the Plates app looks great and functions well on all screen sizes. By following the guidelines and using the provided utilities, you can create components that automatically adapt to different devices without manual adjustments.

For questions or issues, refer to the existing responsive implementations in the codebase or consult this guide.




