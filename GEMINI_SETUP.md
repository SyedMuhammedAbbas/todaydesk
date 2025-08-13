# 🚀 Gemini API Setup Guide

## Overview

Your TodayDesk app now uses Google's Gemini AI instead of OpenAI for generating AI summaries. This provides better availability and potentially different quota limits.

## 🔑 Getting Your Gemini API Key

1. **Visit Google AI Studio**: Go to [https://makersuite.google.com/app/apikey](https://makersuite.google.com/app/apikey)

2. **Sign In**: Use your Google account to sign in

3. **Create API Key**: Click "Create API Key" to generate a new key

4. **Copy the Key**: Copy the generated API key (it starts with "AIza...")

## 📝 Environment Variables

Update your `.env` file with these variables:

```env
EXPO_PUBLIC_GEMINI_API_KEY=your_actual_gemini_api_key_here
EXPO_PUBLIC_GEMINI_MODEL=gemini-2.0-flash
EXPO_PUBLIC_GEMINI_MAX_TOKENS=100
EXPO_PUBLIC_GEMINI_TEMPERATURE=0.7
```

## 🎯 API Details

- **Model**: `gemini-2.0-flash` (latest and fastest)
- **Endpoint**: Direct REST API calls to Google's Gemini service
- **Authentication**: API key in `X-goog-api-key` header
- **Format**: Follows official Gemini API specification

## 💡 Benefits of Gemini

- ✅ **Better Availability**: Often more reliable than OpenAI
- ✅ **Different Quotas**: Separate from your OpenAI usage
- ✅ **Fast Response**: Optimized for quick summaries
- ✅ **Google Integration**: Seamless with Google services

## 🧠 Smart API Usage

The app is optimized to minimize unnecessary API calls:

- **🔄 First Load**: Fetches existing summaries from Supabase
- **💾 Smart Caching**: Only calls Gemini when no summary exists
- **🔄 Manual Refresh**: Force regenerate when needed via refresh button
- **📅 Date Separation**: Today's summary is separate from previous summaries

### How It Works:

1. **Check Supabase First**: Always looks for existing summaries
2. **Conditional Generation**: Only calls Gemini API when no summary exists
3. **Dual Storage**: Saves to both Supabase and local storage
4. **Date Isolation**: Today's summary uses special "today\_" prefix

## 🔍 Testing

1. Add your API key to `.env`
2. Restart the Expo development server
3. Navigate to AI Summary screen
4. Check console logs for API key validation
5. Try generating a summary
6. **Verify**: Subsequent loads should use cached summaries

## 🚨 Troubleshooting

- **API Key Error**: Ensure your key is correct and starts with "AIza"
- **Model Error**: The model name should be exactly "gemini-2.0-flash"
- **Network Error**: Check your internet connection and API key validity
- **No Summary**: Check console logs for "No existing summary found" message

## 📚 API Documentation

For more details, see: [Gemini API Documentation](https://ai.google.dev/docs)

## 💰 Cost Optimization

- **Initial Setup**: One API call per day (when tasks change)
- **Subsequent Loads**: Zero API calls (uses cached summaries)
- **Manual Refresh**: Only when you explicitly request regeneration
- **Estimated Usage**: ~30 API calls per month with daily use
