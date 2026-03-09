import { Dimensions, PixelRatio, Platform } from 'react-native';

// Get screen dimensions
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Design dimensions (based on iPhone 12 Pro as reference)
const DESIGN_WIDTH = 390;
const DESIGN_HEIGHT = 844;

// Screen size categories
export const SCREEN_SIZES = {
  SMALL: 'small',      // < 375px width
  MEDIUM: 'medium',    // 375px - 414px width
  LARGE: 'large',      // > 414px width
};

// Get current screen size category
export const getScreenSize = () => {
  if (SCREEN_WIDTH < 375) return SCREEN_SIZES.SMALL;
  if (SCREEN_WIDTH <= 414) return SCREEN_SIZES.MEDIUM;
  return SCREEN_SIZES.LARGE;
};

// Responsive width calculation
export const responsiveWidth = (width) => {
  const percentage = (width / DESIGN_WIDTH) * 100;
  return (SCREEN_WIDTH * percentage) / 100;
};

// Responsive height calculation
export const responsiveHeight = (height) => {
  const percentage = (height / DESIGN_HEIGHT) * 100;
  return (SCREEN_HEIGHT * percentage) / 100;
};

// Responsive font size calculation
export const responsiveFontSize = (fontSize) => {
  const scale = SCREEN_WIDTH / DESIGN_WIDTH;
  const newSize = fontSize * scale;
  
  // Ensure minimum font size for readability
  const minSize = 12;
  const maxSize = fontSize * 1.5; // Don't scale too large
  
  return Math.max(minSize, Math.min(newSize, maxSize));
};

// Responsive padding/margin calculation
export const responsivePadding = (padding) => {
  const scale = SCREEN_WIDTH / DESIGN_WIDTH;
  return padding * scale;
};

// Get responsive dimensions for specific screen sizes
export const getResponsiveDimensions = () => {
  const screenSize = getScreenSize();
  
  const dimensions = {
    // Base dimensions
    screenWidth: SCREEN_WIDTH,
    screenHeight: SCREEN_HEIGHT,
    screenSize,
    
    // Responsive spacing
    padding: {
      xs: responsivePadding(4),
      sm: responsivePadding(8),
      md: responsivePadding(16),
      lg: responsivePadding(24),
      xl: responsivePadding(32),
    },
    
    // Responsive font sizes
    fontSize: {
      xs: responsiveFontSize(10),
      sm: responsiveFontSize(12),
      md: responsiveFontSize(14),
      lg: responsiveFontSize(16),
      xl: responsiveFontSize(18),
      xxl: responsiveFontSize(20),
      xxxl: responsiveFontSize(24),
      huge: responsiveFontSize(32),
    },
    
    // Responsive icon sizes
    iconSize: {
      xs: responsiveWidth(16),
      sm: responsiveWidth(20),
      md: responsiveWidth(24),
      lg: responsiveWidth(32),
      xl: responsiveWidth(40),
    },
    
    // Responsive button heights
    buttonHeight: {
      sm: responsiveHeight(32),
      md: responsiveHeight(44),
      lg: responsiveHeight(56),
    },
    
    // Responsive input heights
    inputHeight: {
      sm: responsiveHeight(36),
      md: responsiveHeight(44),
      lg: responsiveHeight(52),
    },
    
    // Responsive card dimensions
    card: {
      borderRadius: responsiveWidth(12),
      padding: responsivePadding(16),
      margin: responsivePadding(8),
    },
    
    // Responsive modal dimensions
    modal: {
      maxWidth: responsiveWidth(400),
      borderRadius: responsiveWidth(20),
      padding: responsivePadding(24),
    },
    
    // Responsive image dimensions
    image: {
      profile: {
        sm: responsiveWidth(32),
        md: responsiveWidth(48),
        lg: responsiveWidth(64),
        xl: responsiveWidth(80),
      },
      thumbnail: {
        sm: responsiveWidth(60),
        md: responsiveWidth(80),
        lg: responsiveWidth(100),
      },
    },
  };
  
  // Add screen size specific adjustments
  if (screenSize === SCREEN_SIZES.SMALL) {
    // Reduce spacing and font sizes for small screens
    dimensions.padding = Object.fromEntries(
      Object.entries(dimensions.padding).map(([key, value]) => [key, value * 0.9])
    );
    dimensions.fontSize = Object.fromEntries(
      Object.entries(dimensions.fontSize).map(([key, value]) => [key, value * 0.95])
    );
  } else if (screenSize === SCREEN_SIZES.LARGE) {
    // Increase spacing for large screens
    dimensions.padding = Object.fromEntries(
      Object.entries(dimensions.padding).map(([key, value]) => [key, value * 1.1])
    );
  }
  
  return dimensions;
};

// Responsive style helper
export const createResponsiveStyle = (baseStyle, responsiveOverrides = {}) => {
  const dimensions = getResponsiveDimensions();
  const screenSize = dimensions.screenSize;
  
  let responsiveStyle = { ...baseStyle };
  
  // Apply screen size specific overrides
  if (responsiveOverrides[screenSize]) {
    responsiveStyle = { ...responsiveStyle, ...responsiveOverrides[screenSize] };
  }
  
  // Apply general responsive overrides
  if (responsiveOverrides.all) {
    responsiveStyle = { ...responsiveStyle, ...responsiveOverrides.all };
  }
  
  return responsiveStyle;
};

// Responsive text style helper
export const createResponsiveTextStyle = (baseStyle, size = 'md') => {
  const dimensions = getResponsiveDimensions();
  
  return {
    ...baseStyle,
    fontSize: dimensions.fontSize[size] || baseStyle.fontSize,
    lineHeight: (dimensions.fontSize[size] || baseStyle.fontSize) * 1.4,
  };
};

// Responsive container helper
export const createResponsiveContainer = (baseStyle) => {
  const dimensions = getResponsiveDimensions();
  
  return {
    ...baseStyle,
    paddingHorizontal: dimensions.padding.md,
    paddingVertical: dimensions.padding.sm,
  };
};

// Responsive button helper
export const createResponsiveButton = (baseStyle, size = 'md') => {
  const dimensions = getResponsiveDimensions();
  
  return {
    ...baseStyle,
    height: dimensions.buttonHeight[size],
    paddingHorizontal: dimensions.padding.md,
    borderRadius: responsiveWidth(12),
  };
};

// Responsive input helper
export const createResponsiveInput = (baseStyle, size = 'md') => {
  const dimensions = getResponsiveDimensions();
  
  return {
    ...baseStyle,
    height: dimensions.inputHeight[size],
    paddingHorizontal: dimensions.padding.md,
    fontSize: dimensions.fontSize.md,
    borderRadius: responsiveWidth(12),
  };
};

// Responsive image helper
export const createResponsiveImage = (baseStyle, type = 'thumbnail', size = 'md') => {
  const dimensions = getResponsiveDimensions();
  
  return {
    ...baseStyle,
    width: dimensions.image[type][size],
    height: dimensions.image[type][size],
    borderRadius: dimensions.image[type][size] / 2,
  };
};

// Responsive modal helper
export const createResponsiveModal = (baseStyle) => {
  const dimensions = getResponsiveDimensions();
  
  return {
    ...baseStyle,
    maxWidth: dimensions.modal.maxWidth,
    borderRadius: dimensions.modal.borderRadius,
    padding: dimensions.modal.padding,
  };
};

// Responsive card helper
export const createResponsiveCard = (baseStyle) => {
  const dimensions = getResponsiveDimensions();
  
  return {
    ...baseStyle,
    borderRadius: dimensions.card.borderRadius,
    padding: dimensions.card.padding,
    margin: dimensions.card.margin,
  };
};

// Responsive camera overlay helper
export const createResponsiveCameraOverlay = (baseStyle) => {
  const dimensions = getResponsiveDimensions();
  const screenSize = dimensions.screenSize;
  
  // Adjust overlay dimensions based on screen size
  let overlayWidth = responsiveWidth(320);
  let overlayHeight = responsiveHeight(120);
  
  if (screenSize === SCREEN_SIZES.SMALL) {
    overlayWidth = responsiveWidth(280);
    overlayHeight = responsiveHeight(100);
  } else if (screenSize === SCREEN_SIZES.LARGE) {
    overlayWidth = responsiveWidth(360);
    overlayHeight = responsiveHeight(140);
  }
  
  return {
    ...baseStyle,
    width: overlayWidth,
    height: overlayHeight,
  };
};

// Responsive grid helper
export const createResponsiveGrid = (columns = 2, gap = 8) => {
  const dimensions = getResponsiveDimensions();
  const itemWidth = (SCREEN_WIDTH - (dimensions.padding.md * 2) - (gap * (columns - 1))) / columns;
  
  return {
    width: itemWidth,
    marginBottom: gap,
  };
};

// Responsive spacing helper
export const getResponsiveSpacing = (multiplier = 1) => {
  const dimensions = getResponsiveDimensions();
  return dimensions.padding.md * multiplier;
};

// Responsive font weight helper
export const getResponsiveFontWeight = (baseWeight = '400') => {
  const screenSize = getScreenSize();
  
  // Adjust font weights for better readability on different screen sizes
  if (screenSize === SCREEN_SIZES.SMALL) {
    return '500'; // Slightly bolder for small screens
  }
  
  return baseWeight;
};

// Responsive line height helper
export const getResponsiveLineHeight = (fontSize) => {
  const screenSize = getScreenSize();
  
  // Adjust line height for better readability
  if (screenSize === SCREEN_SIZES.SMALL) {
    return fontSize * 1.5; // More line height for small screens
  }
  
  return fontSize * 1.4;
};

// Responsive shadow helper
export const createResponsiveShadow = (baseShadow = {}) => {
  const screenSize = getScreenSize();
  
  const shadow = {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    ...baseShadow,
  };
  
  // Adjust shadow for different screen sizes
  if (screenSize === SCREEN_SIZES.SMALL) {
    shadow.shadowRadius = 3;
    shadow.elevation = 1;
  } else if (screenSize === SCREEN_SIZES.LARGE) {
    shadow.shadowRadius = 6;
    shadow.elevation = 4;
  }
  
  return shadow;
};

// Responsive border radius helper
export const getResponsiveBorderRadius = (baseRadius = 12) => {
  const screenSize = getScreenSize();
  
  if (screenSize === SCREEN_SIZES.SMALL) {
    return responsiveWidth(baseRadius * 0.9);
  } else if (screenSize === SCREEN_SIZES.LARGE) {
    return responsiveWidth(baseRadius * 1.1);
  }
  
  return responsiveWidth(baseRadius);
};

// Responsive safe area helper
export const getResponsiveSafeArea = () => {
  const screenSize = getScreenSize();
  
  return {
    paddingTop: screenSize === SCREEN_SIZES.SMALL ? responsiveHeight(40) : responsiveHeight(60),
    paddingBottom: responsiveHeight(20),
  };
};

// Export commonly used responsive values
export const RESPONSIVE = {
  width: responsiveWidth,
  height: responsiveHeight,
  fontSize: responsiveFontSize,
  padding: responsivePadding,
  dimensions: getResponsiveDimensions,
  style: createResponsiveStyle,
  text: createResponsiveTextStyle,
  container: createResponsiveContainer,
  button: createResponsiveButton,
  input: createResponsiveInput,
  image: createResponsiveImage,
  modal: createResponsiveModal,
  card: createResponsiveCard,
  cameraOverlay: createResponsiveCameraOverlay,
  grid: createResponsiveGrid,
  spacing: getResponsiveSpacing,
  fontWeight: getResponsiveFontWeight,
  lineHeight: getResponsiveLineHeight,
  shadow: createResponsiveShadow,
  borderRadius: getResponsiveBorderRadius,
  safeArea: getResponsiveSafeArea,
};
