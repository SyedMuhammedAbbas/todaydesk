import React, { useState, useEffect } from "react";
import { View, StyleSheet } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import CONFIG from "./config";
import SplashScreen from "./screens/SplashScreen";
import HowItWorksModal from "./screens/HowItWorksModal";
import HomeScreen from "./screens/HomeScreen";
import AISummaryScreen from "./screens/AISummaryScreen";

type Screen = "splash" | "howItWorks" | "home" | "aiSummary";

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>("splash");
  const [hasSeenHowItWorks, setHasSeenHowItWorks] = useState(false);

  useEffect(() => {
    checkFirstTimeUser();
  }, []);

  const checkFirstTimeUser = async () => {
    try {
      const hasSeen = await AsyncStorage.getItem(
        CONFIG.STORAGE_KEYS.HAS_SEEN_HOW_IT_WORKS
      );
      if (hasSeen === "true") {
        setHasSeenHowItWorks(true);
      }
    } catch (error) {
      console.error("Error checking first time user:", error);
    }
  };

  const handleSplashFinish = () => {
    if (hasSeenHowItWorks) {
      setCurrentScreen("home");
    } else {
      setCurrentScreen("howItWorks");
    }
  };

  const handleHowItWorksClose = async () => {
    try {
      await AsyncStorage.setItem(
        CONFIG.STORAGE_KEYS.HAS_SEEN_HOW_IT_WORKS,
        "true"
      );
      setHasSeenHowItWorks(true);
      setCurrentScreen("home");
    } catch (error) {
      console.error("Error saving first time user status:", error);
      setCurrentScreen("home");
    }
  };

  const handleShowAISummary = () => {
    setCurrentScreen("aiSummary");
  };

  const handleBackFromAISummary = () => {
    setCurrentScreen("home");
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case "splash":
        return <SplashScreen onFinish={handleSplashFinish} />;
      case "howItWorks":
        return <HowItWorksModal onClose={handleHowItWorksClose} />;
      case "home":
        return <HomeScreen onShowAISummary={handleShowAISummary} />;
      case "aiSummary":
        return <AISummaryScreen onBack={handleBackFromAISummary} />;

      default:
        return <HomeScreen onShowAISummary={handleShowAISummary} />;
    }
  };

  return (
    <GestureHandlerRootView style={styles.container}>
      {renderScreen()}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
