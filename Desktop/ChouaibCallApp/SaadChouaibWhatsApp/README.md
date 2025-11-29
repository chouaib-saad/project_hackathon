# SaadChouaibWhatsApp

A WhatsApp-like mobile messaging app built with React Native (Expo), Firebase, and Supabase.

## Features

✅ **Authentication**
- Email/password registration and login
- Firebase Authentication
- Secure session management

✅ **Real-time Messaging**
- Send and receive messages in real-time
- Typing indicators
- Message status (sent ✓, delivered ✓✓, read ✓✓)
- Image sharing in chats

✅ **Contacts Management**
- Real-time contacts list
- Add new contacts manually
- Call/SMS integration
- Delete contacts

✅ **User Profile**
- Avatar upload and management
- Edit profile information
- Custom status messages

✅ **Modern UI/UX**
- WhatsApp-inspired design (#075E54 primary, #25D366 accent)
- Dark theme by default
- Smooth animations and transitions
- Touch-optimized interface (44px minimum targets)

## Tech Stack

- **Frontend**: React Native (Expo), TypeScript
- **Navigation**: React Navigation (Bottom Tabs + Stack)
- **UI Library**: React Native Paper
- **Backend**: Firebase (Auth + Realtime Database)
- **Storage**: Supabase (Image hosting)
- **State Management**: Context API

## Prerequisites

- Node.js 16+ installed
- Expo CLI (`npm install -g expo-cli`)
- Expo Go app on your mobile device (iOS/Android)
- Firebase project with Realtime Database
- Supabase project with storage buckets

## Setup Instructions

### 1. Install Dependencies

```bash
cd SaadChouaibWhatsApp
npm install
```

### 2. Firebase Configuration

The Firebase configuration is already set up in `src/services/firebase.ts` with your project credentials.

**Important**: Make sure your Firebase Realtime Database has the following structure:
```
{
  "users": {},
  "messages": {},
  "threads": {},
  "typing": {},
  "presence": {}
}
```

### 3. Supabase Storage Buckets

Create two public storage buckets in your Supabase project:
- `avatars` - for user profile pictures
- `chat-images` - for chat image uploads

The Supabase configuration is already set up in `src/services/supabase.ts`.

### 4. Run the App

```bash
npx expo start
```

Then:
- Scan the QR code with Expo Go app (Android)
- Or scan with Camera app (iOS) which will open Expo Go

## Project Structure

```
SaadChouaibWhatsApp/
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── AvatarUploader.tsx
│   │   ├── ChatBubble.tsx
│   │   ├── Composer.tsx
│   │   ├── ContactListItem.tsx
│   │   └── TypingIndicator.tsx
│   ├── context/             # React Context providers
│   │   └── AuthContext.tsx
│   ├── navigation/          # Navigation configuration
│   │   └── AppNavigator.tsx
│   ├── screens/             # App screens
│   │   ├── ChatThreadScreen.tsx
│   │   ├── ContactsScreen.tsx
│   │   ├── LoginScreen.tsx
│   │   ├── ProfileScreen.tsx
│   │   └── RegisterScreen.tsx
│   ├── services/            # External service integrations
│   │   ├── firebase.ts
│   │   └── supabase.ts
│   ├── theme/               # Theme configuration
│   │   ├── dark.ts
│   │   ├── light.ts
│   │   └── index.ts
│   └── types.ts             # TypeScript type definitions
├── App.tsx                  # Root component
├── app.json                 # Expo configuration
├── package.json
└── tsconfig.json

```

## Usage

### Register a New Account
1. Open the app
2. Tap "Don't have an account? Register"
3. Fill in your details (name, email, phone, password)
4. Tap "Create Account"

### Add Contacts
1. Go to Profile tab
2. Tap "Add New Contact"
3. Enter contact details
4. Tap "Add"

### Start Chatting
1. Go to Contacts tab
2. Tap on a contact to open chat
3. Type your message or tap the image icon to send photos
4. See typing indicators when the other person is typing

### Profile Management
1. Go to Profile tab
2. Tap the camera icon on your avatar to upload a new photo
3. Tap the edit icon to modify your information
4. Tap "Sign Out" to logout

## Key Features Explained

### Typing Indicators
- Automatically shows when someone is typing
- Clears after 1.5 seconds of inactivity

### Message Status
- **✓** - Message sent
- **✓✓** - Message delivered
- **✓✓ (blue)** - Message read

### Real-time Updates
All data syncs in real-time using Firebase Realtime Database:
- New messages appear instantly
- Contact list updates automatically
- User presence (online/offline) tracked

### Image Uploads
- Images are automatically compressed to 800px width
- Quality optimized to 70% JPEG
- Stored in Supabase storage buckets
- Progress indicator during upload

## Firebase Security Rules (Recommended)

Add these rules to your Firebase Realtime Database:

```json
{
  "rules": {
    "users": {
      "$uid": {
        ".read": true,
        ".write": "$uid === auth.uid"
      }
    },
    "messages": {
      ".read": "auth != null",
      ".write": "auth != null"
    },
    "threads": {
      ".read": "auth != null",
      ".write": "auth != null"
    },
    "typing": {
      ".read": "auth != null",
      ".write": "auth != null"
    },
    "presence": {
      "$uid": {
        ".read": true,
        ".write": "$uid === auth.uid"
      }
    }
  }
}
```

## Troubleshooting

### Images not uploading
- Check Supabase bucket permissions (should be public)
- Verify bucket names match: `avatars` and `chat-images`

### Real-time updates not working
- Verify Firebase Realtime Database URL is correct
- Check that Database is in "unlocked" mode or has proper security rules

### App crashes on startup
- Run `npx expo start --clear` to clear cache
- Delete `node_modules` and run `npm install` again

## Building for Production

### Android
```bash
eas build --platform android
```

### iOS
```bash
eas build --platform ios
```

(Requires Expo Application Services account)

## License

MIT License - feel free to use this project for learning or personal projects.

## Credits

Built with ❤️ using React Native, Firebase, and Supabase.
