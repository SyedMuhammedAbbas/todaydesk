import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Device from "expo-device";
import { supabase } from "../config/supabase";
import CONFIG from "../config";

interface Summary {
  id: string;
  date: string;
  summary: string;
  tasks_completed: string[];
  created_at: string;
}

interface AllSummariesScreenProps {
  onBack: () => void;
}

export default function AllSummariesScreen({
  onBack,
}: AllSummariesScreenProps) {
  const [summaries, setSummaries] = useState<Summary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userId, setUserId] = useState<string>("");

  useEffect(() => {
    initializeUserId();
  }, []);

  useEffect(() => {
    if (userId) {
      loadSummaries();
    }
  }, [userId]);

  const initializeUserId = async () => {
    try {
      // Try to get existing user ID from storage
      let storedUserId = await AsyncStorage.getItem(
        CONFIG.STORAGE_KEYS.DEVICE_USER_ID
      );

      if (!storedUserId) {
        // Generate new user ID using device info
        const deviceId =
          Device.osInternalBuildId ||
          Device.deviceName ||
          Device.modelName ||
          "unknown";
        const timestamp = Date.now().toString();
        storedUserId = `${deviceId}_${timestamp}`;

        // Save for future use
        await AsyncStorage.setItem(
          CONFIG.STORAGE_KEYS.DEVICE_USER_ID,
          storedUserId
        );
      }

      setUserId(storedUserId);
    } catch (error) {
      console.error("Error initializing user ID:", error);
      // Fallback to timestamp-based ID
      setUserId(`user_${Date.now()}`);
    }
  };

  const loadSummaries = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("summaries")
        .select("*")
        .eq("user_id", userId)
        .order("date", { ascending: false });

      if (error) {
        console.error("Error loading summaries:", error);
        return;
      }

      setSummaries(data || []);
    } catch (error) {
      console.error("Error loading summaries:", error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSummaries();
    setRefreshing(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (loading) {
    return (
      <LinearGradient
        colors={CONFIG.UI.GRADIENT_COLORS}
        style={styles.container}
      >
        <StatusBar style="light" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="white" />
          <Text style={styles.loadingText}>Loading summaries...</Text>
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={CONFIG.UI.GRADIENT_COLORS} style={styles.container}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>All Summaries</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {summaries.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📚</Text>
            <Text style={styles.emptyTitle}>No Summaries Yet</Text>
            <Text style={styles.emptyText}>
              Your AI-generated summaries will appear here once you start using
              the app daily.
            </Text>
          </View>
        ) : (
          summaries.map((summary) => (
            <View key={summary.id} style={styles.summaryCard}>
              <View style={styles.summaryHeader}>
                <Text style={styles.summaryDate}>
                  {formatDate(summary.date)}
                </Text>
                <Text style={styles.summaryTime}>
                  {new Date(summary.created_at).toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
              </View>

              <Text style={styles.summaryText}>{summary.summary}</Text>

              {summary.tasks_completed &&
                summary.tasks_completed.length > 0 && (
                  <View style={styles.tasksSection}>
                    <Text style={styles.tasksTitle}>✅ Completed Tasks:</Text>
                    {summary.tasks_completed.map((task, index) => (
                      <Text key={index} style={styles.taskItem}>
                        • {task}
                      </Text>
                    ))}
                  </View>
                )}
            </View>
          ))
        )}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  backButtonText: {
    fontSize: 20,
    color: "white",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "white",
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "white",
    fontSize: 16,
    marginTop: 16,
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: "600",
    color: "white",
    marginBottom: 10,
  },
  emptyText: {
    color: "rgba(255, 255, 255, 0.8)",
    fontSize: 16,
    textAlign: "center",
    lineHeight: 24,
  },
  summaryCard: {
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  summaryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  summaryDate: {
    fontSize: 18,
    fontWeight: "600",
    color: "white",
  },
  summaryTime: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.7)",
  },
  summaryText: {
    color: "white",
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 16,
  },
  tasksSection: {
    marginBottom: 16,
  },
  tasksTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "white",
    marginBottom: 8,
  },
  taskItem: {
    color: "rgba(255, 255, 255, 0.9)",
    fontSize: 14,
    lineHeight: 20,
    marginLeft: 8,
  },
});
