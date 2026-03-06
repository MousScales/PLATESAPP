import { StyleSheet } from 'react-native';
import { RESPONSIVE, getResponsiveDimensions } from './responsive';

const dimensions = getResponsiveDimensions();

// Common responsive styles that can be reused across components
export const responsiveStyles = StyleSheet.create({
  // Container styles
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  
  safeContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingTop: RESPONSIVE.safeArea().paddingTop,
  },
  
  scrollContainer: {
    flex: 1,
    paddingHorizontal: dimensions.padding.md,
  },
  
  // Header styles
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: dimensions.padding.md,
    paddingVertical: dimensions.padding.sm,
    paddingTop: RESPONSIVE.safeArea().paddingTop,
  },
  
  headerTitle: {
    fontSize: dimensions.fontSize.xl,
    fontWeight: RESPONSIVE.fontWeight('700'),
    color: '#000000',
    textAlign: 'center',
    flex: 1,
  },
  
  // Button styles
  primaryButton: {
    ...RESPONSIVE.button({
      backgroundColor: '#007AFF',
      alignItems: 'center',
      justifyContent: 'center',
    }),
  },
  
  primaryButtonText: {
    fontSize: dimensions.fontSize.lg,
    fontWeight: RESPONSIVE.fontWeight('600'),
    color: '#FFFFFF',
  },
  
  secondaryButton: {
    ...RESPONSIVE.button({
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: '#007AFF',
      alignItems: 'center',
      justifyContent: 'center',
    }),
  },
  
  secondaryButtonText: {
    fontSize: dimensions.fontSize.lg,
    fontWeight: RESPONSIVE.fontWeight('600'),
    color: '#007AFF',
  },
  
  // Input styles
  input: {
    ...RESPONSIVE.input({
      backgroundColor: '#F2F2F7',
      borderWidth: 1,
      borderColor: '#E5E5EA',
      color: '#000000',
    }),
  },
  
  inputLabel: {
    fontSize: dimensions.fontSize.md,
    fontWeight: RESPONSIVE.fontWeight('600'),
    color: '#000000',
    marginBottom: dimensions.padding.sm,
  },
  
  // Card styles
  card: {
    ...RESPONSIVE.card({
      backgroundColor: '#FFFFFF',
      ...RESPONSIVE.shadow(),
    }),
  },
  
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: dimensions.padding.sm,
  },
  
  cardTitle: {
    fontSize: dimensions.fontSize.lg,
    fontWeight: RESPONSIVE.fontWeight('700'),
    color: '#000000',
    flex: 1,
  },
  
  cardSubtitle: {
    fontSize: dimensions.fontSize.sm,
    color: '#8E8E93',
    marginTop: dimensions.padding.xs,
  },
  
  // Text styles
  title: {
    fontSize: dimensions.fontSize.xxxl,
    fontWeight: RESPONSIVE.fontWeight('700'),
    color: '#000000',
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.xxxl),
  },
  
  subtitle: {
    fontSize: dimensions.fontSize.lg,
    fontWeight: RESPONSIVE.fontWeight('500'),
    color: '#8E8E93',
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.lg),
  },
  
  body: {
    fontSize: dimensions.fontSize.md,
    fontWeight: RESPONSIVE.fontWeight('400'),
    color: '#000000',
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.md),
  },
  
  caption: {
    fontSize: dimensions.fontSize.sm,
    fontWeight: RESPONSIVE.fontWeight('400'),
    color: '#8E8E93',
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.sm),
  },
  
  // Image styles
  profileImage: {
    ...RESPONSIVE.image({
      backgroundColor: '#F2F2F7',
    }, 'profile', 'md'),
  },
  
  thumbnailImage: {
    ...RESPONSIVE.image({
      backgroundColor: '#F2F2F7',
    }, 'thumbnail', 'md'),
  },
  
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: dimensions.padding.md,
  },
  
  modal: {
    ...RESPONSIVE.modal({
      backgroundColor: '#FFFFFF',
      width: '100%',
      maxHeight: '80%',
    }),
  },
  
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: dimensions.padding.md,
  },
  
  modalTitle: {
    fontSize: dimensions.fontSize.xl,
    fontWeight: RESPONSIVE.fontWeight('700'),
    color: '#000000',
    flex: 1,
  },
  
  // List styles
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: dimensions.padding.sm,
    paddingHorizontal: dimensions.padding.md,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  
  listItemContent: {
    flex: 1,
    marginLeft: dimensions.padding.sm,
  },
  
  listItemTitle: {
    fontSize: dimensions.fontSize.md,
    fontWeight: RESPONSIVE.fontWeight('600'),
    color: '#000000',
  },
  
  listItemSubtitle: {
    fontSize: dimensions.fontSize.sm,
    color: '#8E8E93',
    marginTop: dimensions.padding.xs,
  },
  
  // Form styles
  formGroup: {
    marginBottom: dimensions.padding.md,
  },
  
  formLabel: {
    fontSize: dimensions.fontSize.md,
    fontWeight: RESPONSIVE.fontWeight('600'),
    color: '#000000',
    marginBottom: dimensions.padding.sm,
  },
  
  formInput: {
    ...RESPONSIVE.input({
      backgroundColor: '#F2F2F7',
      borderWidth: 1,
      borderColor: '#E5E5EA',
      color: '#000000',
    }),
  },
  
  formError: {
    fontSize: dimensions.fontSize.sm,
    color: '#FF3B30',
    marginTop: dimensions.padding.xs,
  },
  
  // Camera styles
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  
  cameraOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  
  cameraHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: dimensions.padding.md,
    paddingTop: RESPONSIVE.safeArea().paddingTop,
    paddingBottom: dimensions.padding.md,
    backgroundColor: 'transparent',
    zIndex: 10,
  },
  
  cameraButton: {
    width: dimensions.iconSize.lg,
    height: dimensions.iconSize.lg,
    borderRadius: dimensions.iconSize.lg / 2,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  // Loading styles
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  
  loadingText: {
    fontSize: dimensions.fontSize.md,
    color: '#8E8E93',
    marginTop: dimensions.padding.sm,
  },
  
  // Empty state styles
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: dimensions.padding.xl,
  },
  
  emptyStateIcon: {
    fontSize: dimensions.iconSize.xl * 2,
    color: '#8E8E93',
    marginBottom: dimensions.padding.md,
  },
  
  emptyStateTitle: {
    fontSize: dimensions.fontSize.xl,
    fontWeight: RESPONSIVE.fontWeight('700'),
    color: '#000000',
    textAlign: 'center',
    marginBottom: dimensions.padding.sm,
  },
  
  emptyStateSubtitle: {
    fontSize: dimensions.fontSize.md,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: RESPONSIVE.lineHeight(dimensions.fontSize.md),
  },
  
  // Tab styles
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
    paddingBottom: RESPONSIVE.safeArea().paddingBottom,
  },
  
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: dimensions.padding.sm,
  },
  
  tabIcon: {
    fontSize: dimensions.iconSize.md,
    marginBottom: dimensions.padding.xs,
  },
  
  tabLabel: {
    fontSize: dimensions.fontSize.xs,
    fontWeight: RESPONSIVE.fontWeight('500'),
    color: '#8E8E93',
  },
  
  tabLabelActive: {
    color: '#007AFF',
  },
  
  // Grid styles
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  
  gridItem: {
    ...RESPONSIVE.grid(2, dimensions.padding.sm),
  },
  
  // Responsive spacing utilities
  marginTop: {
    marginTop: dimensions.padding.md,
  },
  
  marginBottom: {
    marginBottom: dimensions.padding.md,
  },
  
  marginHorizontal: {
    marginHorizontal: dimensions.padding.md,
  },
  
  marginVertical: {
    marginVertical: dimensions.padding.md,
  },
  
  paddingTop: {
    paddingTop: dimensions.padding.md,
  },
  
  paddingBottom: {
    paddingBottom: dimensions.padding.md,
  },
  
  paddingHorizontal: {
    paddingHorizontal: dimensions.padding.md,
  },
  
  paddingVertical: {
    paddingVertical: dimensions.padding.md,
  },
  
  // Responsive text utilities
  textCenter: {
    textAlign: 'center',
  },
  
  textLeft: {
    textAlign: 'left',
  },
  
  textRight: {
    textAlign: 'right',
  },
  
  // Responsive flex utilities
  flex1: {
    flex: 1,
  },
  
  flexRow: {
    flexDirection: 'row',
  },
  
  flexColumn: {
    flexDirection: 'column',
  },
  
  alignItemsCenter: {
    alignItems: 'center',
  },
  
  justifyContentCenter: {
    justifyContent: 'center',
  },
  
  justifyContentSpaceBetween: {
    justifyContent: 'space-between',
  },
  
  justifyContentSpaceAround: {
    justifyContent: 'space-around',
  },
  
  // Responsive position utilities
  absolute: {
    position: 'absolute',
  },
  
  relative: {
    position: 'relative',
  },
  
  // Responsive border utilities
  borderTop: {
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
  },
  
  borderBottom: {
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  
  borderLeft: {
    borderLeftWidth: 1,
    borderLeftColor: '#E5E5EA',
  },
  
  borderRight: {
    borderRightWidth: 1,
    borderRightColor: '#E5E5EA',
  },
  
  // Responsive shadow utilities
  shadow: {
    ...RESPONSIVE.shadow(),
  },
  
  shadowLarge: {
    ...RESPONSIVE.shadow({
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 8,
      elevation: 4,
    }),
  },
  
  // Responsive border radius utilities
  borderRadius: {
    borderRadius: RESPONSIVE.borderRadius(12),
  },
  
  borderRadiusSmall: {
    borderRadius: RESPONSIVE.borderRadius(8),
  },
  
  borderRadiusLarge: {
    borderRadius: RESPONSIVE.borderRadius(16),
  },
  
  borderRadiusRound: {
    borderRadius: 9999,
  },
});

// Export individual style categories for easier imports
export const containerStyles = {
  container: responsiveStyles.container,
  safeContainer: responsiveStyles.safeContainer,
  scrollContainer: responsiveStyles.scrollContainer,
};

export const headerStyles = {
  header: responsiveStyles.header,
  headerTitle: responsiveStyles.headerTitle,
};

export const buttonStyles = {
  primaryButton: responsiveStyles.primaryButton,
  primaryButtonText: responsiveStyles.primaryButtonText,
  secondaryButton: responsiveStyles.secondaryButton,
  secondaryButtonText: responsiveStyles.secondaryButtonText,
};

export const inputStyles = {
  input: responsiveStyles.input,
  inputLabel: responsiveStyles.inputLabel,
};

export const cardStyles = {
  card: responsiveStyles.card,
  cardHeader: responsiveStyles.cardHeader,
  cardTitle: responsiveStyles.cardTitle,
  cardSubtitle: responsiveStyles.cardSubtitle,
};

export const textStyles = {
  title: responsiveStyles.title,
  subtitle: responsiveStyles.subtitle,
  body: responsiveStyles.body,
  caption: responsiveStyles.caption,
};

export const imageStyles = {
  profileImage: responsiveStyles.profileImage,
  thumbnailImage: responsiveStyles.thumbnailImage,
};

export const modalStyles = {
  modalOverlay: responsiveStyles.modalOverlay,
  modal: responsiveStyles.modal,
  modalHeader: responsiveStyles.modalHeader,
  modalTitle: responsiveStyles.modalTitle,
};

export const listStyles = {
  listItem: responsiveStyles.listItem,
  listItemContent: responsiveStyles.listItemContent,
  listItemTitle: responsiveStyles.listItemTitle,
  listItemSubtitle: responsiveStyles.listItemSubtitle,
};

export const formStyles = {
  formGroup: responsiveStyles.formGroup,
  formLabel: responsiveStyles.formLabel,
  formInput: responsiveStyles.formInput,
  formError: responsiveStyles.formError,
};

export const cameraStyles = {
  cameraContainer: responsiveStyles.cameraContainer,
  cameraOverlay: responsiveStyles.cameraOverlay,
  cameraHeader: responsiveStyles.cameraHeader,
  cameraButton: responsiveStyles.cameraButton,
};

export const loadingStyles = {
  loadingContainer: responsiveStyles.loadingContainer,
  loadingText: responsiveStyles.loadingText,
};

export const emptyStateStyles = {
  emptyState: responsiveStyles.emptyState,
  emptyStateIcon: responsiveStyles.emptyStateIcon,
  emptyStateTitle: responsiveStyles.emptyStateTitle,
  emptyStateSubtitle: responsiveStyles.emptyStateSubtitle,
};

export const tabStyles = {
  tabBar: responsiveStyles.tabBar,
  tabItem: responsiveStyles.tabItem,
  tabIcon: responsiveStyles.tabIcon,
  tabLabel: responsiveStyles.tabLabel,
  tabLabelActive: responsiveStyles.tabLabelActive,
};

export const gridStyles = {
  gridContainer: responsiveStyles.gridContainer,
  gridItem: responsiveStyles.gridItem,
};

export const utilityStyles = {
  // Spacing
  marginTop: responsiveStyles.marginTop,
  marginBottom: responsiveStyles.marginBottom,
  marginHorizontal: responsiveStyles.marginHorizontal,
  marginVertical: responsiveStyles.marginVertical,
  paddingTop: responsiveStyles.paddingTop,
  paddingBottom: responsiveStyles.paddingBottom,
  paddingHorizontal: responsiveStyles.paddingHorizontal,
  paddingVertical: responsiveStyles.paddingVertical,
  
  // Text
  textCenter: responsiveStyles.textCenter,
  textLeft: responsiveStyles.textLeft,
  textRight: responsiveStyles.textRight,
  
  // Flex
  flex1: responsiveStyles.flex1,
  flexRow: responsiveStyles.flexRow,
  flexColumn: responsiveStyles.flexColumn,
  alignItemsCenter: responsiveStyles.alignItemsCenter,
  justifyContentCenter: responsiveStyles.justifyContentCenter,
  justifyContentSpaceBetween: responsiveStyles.justifyContentSpaceBetween,
  justifyContentSpaceAround: responsiveStyles.justifyContentSpaceAround,
  
  // Position
  absolute: responsiveStyles.absolute,
  relative: responsiveStyles.relative,
  
  // Border
  borderTop: responsiveStyles.borderTop,
  borderBottom: responsiveStyles.borderBottom,
  borderLeft: responsiveStyles.borderLeft,
  borderRight: responsiveStyles.borderRight,
  
  // Shadow
  shadow: responsiveStyles.shadow,
  shadowLarge: responsiveStyles.shadowLarge,
  
  // Border radius
  borderRadius: responsiveStyles.borderRadius,
  borderRadiusSmall: responsiveStyles.borderRadiusSmall,
  borderRadiusLarge: responsiveStyles.borderRadiusLarge,
  borderRadiusRound: responsiveStyles.borderRadiusRound,
};

export default responsiveStyles;




