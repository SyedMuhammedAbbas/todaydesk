import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import CONFIG from "../config";

interface HowItWorksModalProps {
  onClose: () => void;
}

const { width, height } = Dimensions.get("window");

export default function HowItWorksModal({ onClose }: HowItWorksModalProps) {
  const features = [
    {
      icon: "📝",
      title: "Single Screen",
      description:
        "Everything you need is visible at once. No navigation, no distractions.",
    },
    {
      icon: "✅",
      title: "Quick Tasks",
      description:
        "Add, complete, and manage your daily tasks with beautiful animations.",
    },
    {
      icon: "🤖",
      title: "AI Summaries",
      description:
        "Get intelligent insights about yesterday's work automatically.",
    },
  ];

  return (
    <View style={styles.overlay}>
      <LinearGradient
        colors={CONFIG.UI.GRADIENT_COLORS as [string, string]}
        style={styles.container}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Welcome to TodayDesk!</Text>
          <Text style={styles.subtitle}>Here's how it works</Text>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {features.map((feature, index) => (
            <View key={index} style={styles.featureItem}>
              <Text style={styles.featureIcon}>{feature.icon}</Text>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>{feature.title}</Text>
                <Text style={styles.featureDescription}>
                  {feature.description}
                </Text>
              </View>
            </View>
          ))}

          <View style={styles.tipContainer}>
            <Text style={styles.tipTitle}>💡 Pro Tip</Text>
            <Text style={styles.tipText}>
              Focus on today's work. Let AI handle the reflection. Keep it
              simple and beautiful.
            </Text>
          </View>
        </ScrollView>

        <TouchableOpacity style={styles.getStartedButton} onPress={onClose}>
          <Text style={styles.getStartedText}>Get Started</Text>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    zIndex: 1000,
  },
  container: {
    flex: 1,
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  header: {
    alignItems: "center",
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "white",
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 18,
    color: "rgba(255, 255, 255, 0.8)",
    textAlign: "center",
  },
  content: {
    flex: 1,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  featureIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "white",
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.8)",
    lineHeight: 20,
  },
  tipContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 16,
    padding: 20,
    marginTop: 10,
    marginBottom: 20,
  },
  tipTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "white",
    marginBottom: 8,
  },
  tipText: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.8)",
    lineHeight: 20,
  },
  getStartedButton: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
    marginBottom: 30,
  },
  getStartedText: {
    fontSize: 18,
    fontWeight: "600",
    color: "white",
  },
});
