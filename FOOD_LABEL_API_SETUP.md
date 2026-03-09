# Food Label API Setup Guide

This guide explains how to set up the real APIs for food label scanning instead of using mock data.

## Required APIs

### 1. OCR.space API (Required)
**Purpose**: Extract text from nutrition label images

**Setup**:
1. Go to [OCR.space](https://ocr.space/)
2. Sign up for a free account
3. Get your API key from the dashboard
4. Update the API key in `src/services/foodLabelService.js`:

```javascript
static OCR_API_KEY = 'your-actual-api-key-here';
```

**Free Tier**: 25,000 requests per month

### 2. Edamam Nutrition API (Optional)
**Purpose**: Enhance nutrition data with detailed information

**Setup**:
1. Go to [Edamam Developer Portal](https://developer.edamam.com/)
2. Create a new application
3. Get your App ID and App Key
4. Update the credentials in `src/services/foodLabelService.js`:

```javascript
static NUTRITION_APP_ID = 'your-app-id-here';
static NUTRITION_APP_KEY = 'your-app-key-here';
```

**Free Tier**: 10,000 requests per month

## How It Works

1. **Image Capture**: User takes photo of nutrition label
2. **OCR Processing**: Image is sent to OCR.space to extract text
3. **Text Parsing**: Service parses nutrition information from extracted text
4. **API Enhancement**: (Optional) Edamam API provides additional nutrition details
5. **Results**: Parsed data is displayed in the manual log screen

## Testing Without APIs

If you want to test without setting up APIs, you can temporarily enable fallback mode:

```javascript
// In src/services/foodLabelService.js
static FALLBACK_MODE = true;
```

This will use mock data for testing purposes.

## API Costs

- **OCR.space**: Free tier includes 25,000 requests/month
- **Edamam**: Free tier includes 10,000 requests/month
- **Total**: Sufficient for development and light production use

## Error Handling

The service includes comprehensive error handling:
- OCR failures fall back to manual entry
- Network errors are handled gracefully
- User gets clear feedback on what went wrong

## Security Notes

- API keys are stored in the client code (not recommended for production)
- For production, use environment variables or a backend proxy
- Consider rate limiting to prevent abuse

## Troubleshooting

### OCR Not Working
- Check API key is correct
- Verify image quality (clear, well-lit photos work best)
- Check network connectivity

### Nutrition API Not Working
- Verify App ID and App Key
- Check if you've exceeded free tier limits
- Ensure food name is recognizable

### No Text Extracted
- Try taking a clearer photo
- Ensure nutrition label is well-lit
- Check if text is in English (OCR.space supports multiple languages)

## Production Considerations

1. **Move API keys to environment variables**
2. **Implement rate limiting**
3. **Add caching for repeated requests**
4. **Use a backend proxy for API calls**
5. **Add user authentication and usage tracking**
