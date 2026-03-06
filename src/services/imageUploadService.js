/**
 * Image Upload Service
 * Handles uploading images to Firebase Storage and returning download URLs
 */

import { storage } from '../config/firebase';
import { ref, getDownloadURL, deleteObject } from 'firebase/storage';
import { auth } from '../config/firebase';

class ImageUploadService {
  /**
   * Upload an image to Firebase Storage
   * @param {string} imageUri - Local URI of the image (file:// or content://)
   * @param {string} userId - User ID for organizing storage paths
   * @param {string} type - Type of image: 'profile', 'post', 'food', 'workout'
   * @param {string} itemId - Optional item ID (for posts, foods, etc.)
   * @returns {Promise<{success: boolean, url: string|null, error: string|null}>}
   */
  static async uploadImage(imageUri, userId, type = 'post', itemId = null) {
    try {
      if (!imageUri) {
        return { success: false, url: null, error: 'No image URI provided' };
      }

      if (!userId) {
        return { success: false, url: null, error: 'User ID is required' };
      }

      // Check if the URI is already a Firebase Storage URL (starts with https://)
      if (imageUri.startsWith('https://') || imageUri.startsWith('http://')) {
        console.log('Image is already a URL, skipping upload:', imageUri);
        return { success: true, url: imageUri, error: null };
      }

      console.log('📤 Uploading image:', { imageUri, userId, type, itemId });

      // Detect content type from URI extension
      let contentType = 'image/jpeg'; // Default content type
      let fileExtension = 'jpg'; // Default extension
      const uriLower = imageUri.toLowerCase();
      if (uriLower.includes('.png')) {
        contentType = 'image/png';
        fileExtension = 'png';
      } else if (uriLower.includes('.jpg') || uriLower.includes('.jpeg')) {
        contentType = 'image/jpeg';
        fileExtension = 'jpg';
      } else if (uriLower.includes('.webp')) {
        contentType = 'image/webp';
        fileExtension = 'webp';
      }
      console.log('📋 Detected content type from URI:', contentType);

      // Read file as blob using fetch (works reliably in React Native)
      console.log('📤 Fetching file from URI:', imageUri);
      let blob;
      
      try {
        const response = await fetch(imageUri);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch file: ${response.status} ${response.statusText}`);
        }
        
        blob = await response.blob();
        console.log('✅ Blob created, size:', blob.size, 'type:', blob.type);
        
        if (!blob || blob.size === 0) {
          throw new Error('File is empty or could not be read');
        }
      } catch (fileError) {
        console.error('❌ Error reading file:', fileError);
        console.error('❌ Error type:', fileError.constructor.name);
        console.error('❌ Error message:', fileError.message);
        throw new Error(`Failed to read image file: ${fileError.message}`);
      }

      // Generate storage path with correct file extension
      const timestamp = Date.now();
      const randomId = Math.random().toString(36).substring(2, 15);
      const fileName = `${timestamp}_${randomId}.${fileExtension}`;
      
      let storagePath;
      switch (type) {
        case 'profile':
          storagePath = `users/${userId}/profile/${fileName}`;
          break;
        case 'post':
          storagePath = `users/${userId}/posts/${itemId || timestamp}/${fileName}`;
          break;
        case 'food':
          storagePath = `users/${userId}/foods/${itemId || timestamp}/${fileName}`;
          break;
        case 'workout':
          storagePath = `users/${userId}/workouts/${itemId || timestamp}/${fileName}`;
          break;
        default:
          storagePath = `users/${userId}/uploads/${fileName}`;
      }

      // Upload using Firebase Storage REST API (works reliably in React Native)
      console.log('📤 Uploading to Firebase Storage:', storagePath);
      console.log('📋 Content type:', contentType);
      
      try {
        // Get auth token
        const user = auth.currentUser;
        if (!user) {
          throw new Error('User not authenticated');
        }
        const token = await user.getIdToken();
        
        // Encode storage path for URL
        const encodedPath = encodeURIComponent(storagePath);
        const bucket = 'plates-6dc08.firebasestorage.app';
        const uploadUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket}/o?name=${encodedPath}`;
        
        console.log('⏳ Starting upload with REST API...');
        
        // Upload blob directly using fetch
        const uploadResponse = await fetch(uploadUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': contentType,
          },
          body: blob,
        });
        
        if (!uploadResponse.ok) {
          const errorText = await uploadResponse.text();
          throw new Error(`Upload failed: ${uploadResponse.status} ${uploadResponse.statusText} - ${errorText}`);
        }
        
        const uploadResult = await uploadResponse.json();
        console.log('✅ Upload completed successfully');
        console.log('📋 Upload result:', uploadResult);
        
        // Get download URL from the upload result
        // The upload result should have downloadTokens
        let downloadURL;
        if (uploadResult.downloadTokens) {
          downloadURL = `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(storagePath)}?alt=media&token=${uploadResult.downloadTokens}`;
        } else {
          // Fallback: Get download URL via REST API
          const downloadUrlResponse = await fetch(`https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(storagePath)}?alt=media`, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`,
            },
          });
          if (downloadUrlResponse.ok) {
            // The response should redirect or contain the URL
            downloadURL = downloadUrlResponse.url;
          } else {
            // Last resort: construct URL without token (may require public access)
            downloadURL = `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(storagePath)}?alt=media`;
          }
        }
        console.log('✅ Image uploaded successfully:', downloadURL);

        return { success: true, url: downloadURL, error: null };
      } catch (uploadError) {
        console.error('❌ Upload error:', uploadError);
        console.error('❌ Error code:', uploadError.code);
        console.error('❌ Error message:', uploadError.message);
        throw uploadError;
      }
    } catch (error) {
      console.error('❌ Error uploading image:', error);
      console.error('❌ Error details:', {
        code: error.code,
        message: error.message,
        stack: error.stack
      });
      return { success: false, url: null, error: error.message || 'Unknown error occurred' };
    }
  }


  /**
   * Upload multiple images
   * @param {Array<{uri: string, type?: string, itemId?: string}>} images - Array of image objects
   * @param {string} userId - User ID
   * @returns {Promise<Array<{success: boolean, url: string|null, error: string|null}>>}
   */
  static async uploadMultipleImages(images, userId) {
    const uploadPromises = images.map((image) =>
      this.uploadImage(image.uri, userId, image.type || 'post', image.itemId || null)
    );
    return Promise.all(uploadPromises);
  }

  /**
   * Delete an image from Firebase Storage
   * @param {string} imageUrl - Firebase Storage download URL
   * @returns {Promise<{success: boolean, error: string|null}>}
   */
  static async deleteImage(imageUrl) {
    try {
      if (!imageUrl || !imageUrl.startsWith('https://')) {
        return { success: false, error: 'Invalid image URL' };
      }

      // Extract the path from the URL
      const urlParts = imageUrl.split('/');
      const pathIndex = urlParts.findIndex(part => part === 'o');
      if (pathIndex === -1) {
        return { success: false, error: 'Could not extract path from URL' };
      }

      const encodedPath = urlParts[pathIndex + 1].split('?')[0];
      const decodedPath = decodeURIComponent(encodedPath);

      const storageRef = ref(storage, decodedPath);
      await deleteObject(storageRef);

      console.log('✅ Image deleted successfully:', decodedPath);
      return { success: true, error: null };
    } catch (error) {
      console.error('❌ Error deleting image:', error);
      return { success: false, error: error.message };
    }
  }
}

export default ImageUploadService;

