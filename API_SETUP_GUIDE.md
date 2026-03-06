# 🍎 Free Food API Setup Guide

## 🥇 **Recommended: Edamam Food Database API**

### **Why Edamam?**
- ✅ **100,000 API calls/month FREE**
- ✅ **900,000+ foods** in database
- ✅ **High-quality nutritional data**
- ✅ **Easy integration**
- ✅ **Great documentation**

### **Setup Steps:**

1. **Visit**: [developer.edamam.com/food-database-api](https://developer.edamam.com/food-database-api)

2. **Sign up** for a free account

3. **Create a new application**:
   - Application Name: "Plates Food Database"
   - Description: "Food tracking app with nutritional data"

4. **Get your credentials**:
   - App ID: `xxxxxxxx`
   - App Key: `xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`

5. **Update the service**:
   ```javascript
   // In src/services/foodDatabaseService.js
   const EDAMAM_APP_ID = 'your_app_id_here';
   const EDAMAM_APP_KEY = 'your_app_key_here';
   ```

6. **Test it!** Search for foods in your app

---

## 🥈 **Alternative: USDA FoodData Central API**

### **Why USDA?**
- ✅ **Completely FREE** (no limits)
- ✅ **Official government data**
- ✅ **Most comprehensive database**
- ✅ **No registration required**

### **Setup Steps:**

1. **Visit**: [fdc.nal.usda.gov/api-guide.html](https://fdc.nal.usda.gov/api-guide.html)

2. **Get API key** (free, instant)

3. **Update the service**:
   ```javascript
   // In src/services/foodDatabaseService.js
   const USDA_API_KEY = 'your_api_key_here';
   ```

4. **Switch to USDA** (uncomment USDA methods)

---

## 🥉 **Alternative: Open Food Facts API**

### **Why Open Food Facts?**
- ✅ **Completely FREE** (no limits)
- ✅ **Open source**
- ✅ **Barcode integration**
- ✅ **No registration required**

### **Setup Steps:**

1. **No setup needed!** It's completely free

2. **Use directly**:
   ```javascript
   // Already configured in the service
   const OPENFOODFACTS_API = 'https://world.openfoodfacts.org/api/v0';
   ```

---

## 🚀 **Quick Start (USDA) - ALREADY CONFIGURED!**

✅ **Your app is already using the USDA API!**
- API Key: `FCAWW4LC8yBwxtEsHwtipt7gAUFad23G5IQ5h474`
- Status: **ACTIVE** - Real food data is flowing into your app
- No additional setup needed!

## 📊 **API Comparison**

| API | Free Calls/Month | Database Size | Setup Time | Data Quality |
|-----|------------------|---------------|------------|--------------|
| **Edamam** | 100,000 | 900,000+ | 2 min | ⭐⭐⭐⭐⭐ |
| **USDA** | Unlimited | 300,000+ | 1 min | ⭐⭐⭐⭐⭐ |
| **Open Food Facts** | Unlimited | 2,000,000+ | 0 min | ⭐⭐⭐ |

## 🔧 **Current Status**

Your app is **LIVE with real USDA data**! 🎉
- ✅ **USDA API Key**: `FCAWW4LC8yBwxtEsHwtipt7gAUFad23G5IQ5h474`
- ✅ **Real food data** flowing from USDA database
- ✅ **300,000+ foods** available
- ✅ **Official government data**
- ✅ **Fallback to mock data** if API fails
- ✅ **Handle errors gracefully**
- ✅ **Transform data** to your app's format

**You're all set!** Search for any food and get real nutritional data! 🚀
