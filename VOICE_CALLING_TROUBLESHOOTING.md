# Voice Calling API - Troubleshooting Guide

## Current Status

✅ **API Integration Complete** - All endpoints are properly integrated  
✅ **Error Handling Fixed** - No more "users.map is not a function" error  
⚠️ **Issue**: API returns empty array (no available users)

## The Problem

The error message "There are no users available for calling right now" means the API is working correctly, but it's returning an empty list of users. This could be due to:

1. **No users are currently online** in the system
2. **Authentication issue** - Your auth token might not be valid or missing
3. **API permissions** - Your account might not have permission to see available users
4. **Backend configuration** - The backend might not have any test users set up

## Debug Tool Created

I've created a **Voice Call Debug Tool** to help diagnose the issue.

### How to Access the Debug Tool:

1. Open your browser
2. Navigate to: **http://localhost:5173/voice-debug**
3. You'll see a debug interface with several test buttons

### Using the Debug Tool:

Click each button in order to diagnose the issue:

1. **Check Configuration** - Verifies:
   - API Base URL is correct
   - Authentication token exists in localStorage
   
2. **Test Get Available Users** - Calls the API and shows:
   - Raw API response
   - Number of users returned
   - Details of each user (if any)
   
3. **Test WebRTC Config** - Verifies WebRTC configuration is working

4. **Test Update Availability** - Sets your status to "online"

### What to Look For:

#### ✅ If you see "No auth token found":
```
Solution: You need to log in first
1. Go to /login
2. Log in with your credentials
3. Return to /voice-debug and try again
```

#### ✅ If you see "401 Unauthorized" or "403 Forbidden":
```
Solution: Your token is invalid or expired
1. Log out and log back in
2. Check if your account has the right permissions
```

#### ✅ If you see "No users available" but no errors:
```
Solution: The API is working, but there are no online users
1. You need another user account to be online
2. Or ask the backend team to create test users
3. Try setting your own availability to "online" first
```

#### ✅ If you see network errors:
```
Solution: Check backend connectivity
1. Verify the backend URL in .env file
2. Check if backend is running
3. Check CORS settings on backend
```

## Quick Fixes

### Fix 1: Ensure You're Logged In

```typescript
// Check in browser console:
localStorage.getItem('authToken') || localStorage.getItem('token')
// Should return a JWT token string
```

### Fix 2: Set Your Availability to Online

Before trying to call someone, you need to be "online":

1. Go to /voice-debug
2. Click "Test Update Availability"
3. This sets your status to ONLINE
4. Then try "Test Get Available Users" again

### Fix 3: Create Test Users (Backend Team)

The backend needs at least 2 users online to test calling:
- User A (you) - needs to be online
- User B (test user) - needs to be online

## API Endpoints Being Used

```
GET  /api/v1/calls/available-users
PUT  /api/v1/calls/availability
POST /api/v1/calls/initiate
POST /api/v1/calls/{callId}/end
POST /api/v1/calls/{callId}/rate
GET  /api/v1/calls/webrtc-config
```

## Expected API Response Format

### Available Users Response:
```json
[
  {
    "userId": "user-123",
    "fullName": "John Doe",
    "avatarUrl": "https://...",
    "preferredLanguage": "English",
    "status": "ONLINE",
    "lastActiveAt": "2025-12-05T12:00:00Z"
  }
]
```

### Initiate Call Response:
```json
{
  "callId": "call-456",
  "callerId": "your-user-id",
  "callerName": "Your Name",
  "calleeId": "user-123",
  "calleeName": "John Doe",
  "status": "RINGING",
  "initiatedAt": "2025-12-05T12:00:00Z"
}
```

## Common Issues & Solutions

### Issue: "Failed to fetch" or Network Error
**Cause**: Backend is not accessible  
**Solution**: 
- Check if backend is running
- Verify VITE_API_BASE_URL in .env file
- Check network/firewall settings

### Issue: "401 Unauthorized"
**Cause**: Not logged in or token expired  
**Solution**: 
- Log in again
- Check if token exists: `localStorage.getItem('authToken')`

### Issue: "No users available"
**Cause**: No other users are online  
**Solution**: 
- Set your own status to online first
- Have another user log in and set status to online
- Ask backend team to create test users

### Issue: "users.map is not a function"
**Cause**: API returning non-array response  
**Solution**: ✅ Already fixed! The code now handles this gracefully

## Testing Checklist

- [ ] Backend API is running and accessible
- [ ] You are logged in (check localStorage for token)
- [ ] Your availability is set to ONLINE
- [ ] At least one other user is online
- [ ] CORS is configured correctly on backend
- [ ] API base URL is correct in .env file

## Next Steps

1. **Go to http://localhost:5173/voice-debug**
2. **Click "Check Configuration"** - Verify setup
3. **Click "Test Update Availability"** - Set yourself online
4. **Click "Test Get Available Users"** - See if any users appear
5. **Check the console logs** for detailed error messages

If you see users in the debug tool, the Voice Calling feature on the dashboard should work!

## Contact Backend Team

If the debug tool shows that the API is working but returns no users, you need to coordinate with the backend team to:

1. Create test user accounts
2. Ensure users can be set to "ONLINE" status
3. Verify the `/api/v1/calls/available-users` endpoint returns online users
4. Check database for user availability records

## Files Modified

1. `src/lib/api/voiceCalling.ts` - Added array validation and better error handling
2. `src/components/dashboard/VoiceCalling.tsx` - Added detailed logging
3. `src/pages/VoiceCallDebug.tsx` - NEW: Debug tool
4. `src/App.tsx` - Added route for debug tool

---

**Remember**: The Voice Calling feature requires at least 2 users to be online simultaneously to work!
