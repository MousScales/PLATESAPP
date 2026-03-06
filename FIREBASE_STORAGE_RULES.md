# Firebase Storage Security Rules

## Recommended Rules for Image Uploads

These rules allow:
- ✅ Authenticated users to upload images to their own user folder
- ✅ Anyone to read images (for public posts and profile pictures)
- ✅ Users to delete only their own images
- ✅ Proper security for profile pictures, posts, foods, and workouts

### Storage Rules:

```javascript
rules_version = '2';

service firebase.storage {
  match /b/{bucket}/o {
    // Helper function to check if user is authenticated
    function isAuthenticated() {
      return request.auth != null;
    }
    
    // Helper function to check if user owns the path
    function isOwner(userId) {
      return isAuthenticated() && request.auth.uid == userId;
    }
    
    // Profile pictures - users can upload/delete their own, everyone can read
    match /users/{userId}/profile/{fileName} {
      allow read: if true; // Public read for profile pictures
      allow write: if isOwner(userId) && 
                      request.resource.size < 5 * 1024 * 1024 && // 5MB limit
                      request.resource.contentType.matches('image/.*');
      allow delete: if isOwner(userId);
    }
    
    // Post images - users can upload/delete their own, everyone can read
    match /users/{userId}/posts/{postId}/{fileName} {
      allow read: if true; // Public read for posts
      allow write: if isOwner(userId) && 
                      request.resource.size < 10 * 1024 * 1024 && // 10MB limit
                      request.resource.contentType.matches('image/.*');
      allow delete: if isOwner(userId);
    }
    
    // Food images - users can upload/delete their own, everyone can read
    match /users/{userId}/foods/{foodId}/{fileName} {
      allow read: if true; // Public read for food images
      allow write: if isOwner(userId) && 
                      request.resource.size < 10 * 1024 * 1024 && // 10MB limit
                      request.resource.contentType.matches('image/.*');
      allow delete: if isOwner(userId);
    }
    
    // Workout images - users can upload/delete their own, everyone can read
    match /users/{userId}/workouts/{workoutId}/{fileName} {
      allow read: if true; // Public read for workout images
      allow write: if isOwner(userId) && 
                      request.resource.size < 10 * 1024 * 1024 && // 10MB limit
                      request.resource.contentType.matches('image/.*');
      allow delete: if isOwner(userId);
    }
    
    // General uploads folder - users can upload/delete their own, everyone can read
    match /users/{userId}/uploads/{fileName} {
      allow read: if true; // Public read
      allow write: if isOwner(userId) && 
                      request.resource.size < 10 * 1024 * 1024 && // 10MB limit
                      request.resource.contentType.matches('image/.*');
      allow delete: if isOwner(userId);
    }
    
    // Deny all other paths
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
```

## How to Apply These Rules

1. Go to Firebase Console → Storage → Rules
2. Replace the existing rules with the rules above
3. Click "Publish"

## Security Features

✅ **Authentication Required**: Only authenticated users can upload
✅ **User Isolation**: Users can only upload to their own folder (`users/{userId}/...`)
✅ **Public Read**: Anyone can view images (needed for public posts/profile pics)
✅ **File Size Limits**: Prevents abuse (5MB for profiles, 10MB for posts/foods/workouts)
✅ **Content Type Validation**: Only allows image files
✅ **Delete Protection**: Users can only delete their own images

## Testing

After applying these rules, test:
- ✅ Profile picture upload
- ✅ Post image upload
- ✅ Food image upload
- ✅ Workout image upload
- ✅ Image viewing (should work for all users)
- ✅ Image deletion (should only work for owner)








