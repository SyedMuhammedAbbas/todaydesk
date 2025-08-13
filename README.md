# TodayDesk - Single-Screen Daily Planner

A beautiful, minimalistic single-screen daily planner app that focuses on today's tasks and uses AI to summarize yesterday's work.

## ✨ Features

- **Single Screen Design**: No navigation, no clutter - just today's focus
- **AI-Powered Summaries**: Automatically generates inspiring summaries of yesterday's work
- **Clean Task Management**: Add, complete, and delete tasks with beautiful animations

- **Beautiful UI**: Modern gradient design with smooth interactions
- **Local Storage**: All data is stored locally on your device
- **Cross-Platform**: Works on iOS, Android, and Web

## 🚀 Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Expo CLI (`npm install -g @expo/cli`)

### Installation

1. **Clone or download the project**

   ```bash
   cd TodayDesk
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up OpenAI API Key** (Optional but recommended)

   To enable AI summaries, you'll need an OpenAI API key:

   - Get your API key from [OpenAI Platform](https://platform.openai.com/api-keys)
   - Open `App.tsx` and replace `'your-openai-api-key-here'` with your actual API key
   - Or set it as an environment variable

4. **Start the development server**

   ```bash
   npm start
   ```

5. **Run on your device**
   - Scan the QR code with Expo Go app (iOS/Android)
   - Press `w` for web version
   - Press `a` for Android emulator
   - Press `i` for iOS simulator

## 🔧 Configuration

### OpenAI API Setup

The app uses OpenAI's GPT-3.5-turbo model to generate daily summaries. To enable this feature:

1. Get an API key from [OpenAI Platform](https://platform.openai.com/api-keys)
2. Replace the placeholder in `App.tsx`:
   ```typescript
   const apiKey = "your-actual-api-key-here";
   ```

### Customization

You can easily customize the app by modifying:

- **Colors**: Update the gradient colors in the `LinearGradient` component
- **Styling**: Modify the `styles` object in `App.tsx`
- **AI Prompts**: Customize the summary generation prompt in `generateYesterdaySummary()`

## 📱 How It Works

### Daily Workflow

1. **Morning**: Open the app to see yesterday's AI-generated summary
2. **Throughout the day**: Add tasks as you work
3. **Evening**: Complete tasks
4. **Next morning**: AI automatically summarizes yesterday's work

### Data Storage

- All data is stored locally using AsyncStorage
- Data is organized by date (e.g., `tasks_2024-01-15`)
- Previous day's data is used to generate summaries
- No data is sent to external servers (except OpenAI for summaries)

### AI Summary Generation

The AI generates summaries based on:

- Completed tasks from yesterday
- Focuses on accomplishments and key insights
- Keeps summaries concise and inspiring

## 🎨 Design Philosophy

- **Minimalism**: One screen, no distractions
- **Focus**: Only today's work is visible
- **Beauty**: Modern gradient design with smooth interactions
- **Efficiency**: Quick task entry and completion
- **Reflection**: AI-powered insights from yesterday's work

## 🛠️ Technical Details

- **Framework**: React Native with Expo
- **Language**: TypeScript
- **Storage**: AsyncStorage for local data persistence
- **AI**: OpenAI GPT-3.5-turbo for summaries
- **UI**: Custom components with React Native StyleSheet
- **Gradients**: Expo LinearGradient for beautiful backgrounds

## 📋 Project Structure

```
TodayDesk/
├── App.tsx              # Main application with screen navigation
├── screens/             # Screen components
│   ├── SplashScreen.tsx     # App launch screen
│   ├── HowItWorksModal.tsx  # First-time user guide
│   ├── HomeScreen.tsx       # Main task creation screen
│   ├── AISummaryScreen.tsx  # AI summary display
│   └── index.ts             # Screen exports
├── config.ts            # Configuration & API keys
├── package.json         # Dependencies and scripts
├── app.json            # Expo configuration
├── tsconfig.json       # TypeScript configuration
├── babel.config.js     # Babel configuration
└── README.md           # This file
```

## 🔮 Future Enhancements

- **Themes**: Multiple color schemes
- **Export**: Share daily summaries
- **Statistics**: Track productivity trends
- **Reminders**: Push notifications for tasks
- **Sync**: Cloud backup and cross-device sync

## 🤝 Contributing

Feel free to submit issues, feature requests, or pull requests to improve the app!

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 💡 Tips for Best Experience

1. **Complete tasks regularly** to get better AI summaries
2. **Be specific** with task descriptions for more meaningful summaries
3. **Review yesterday's summary** to maintain momentum and focus

---

**TodayDesk** - Focus on today, learn from yesterday, plan for tomorrow.
