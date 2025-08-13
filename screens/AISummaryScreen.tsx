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
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";

import * as Device from "expo-device";
import CONFIG from "../config";
import { supabase } from "../config/supabase";

interface Task {
  id: string;
  text: string;
  completed: boolean;
  createdAt: Date;
}

interface AISummaryScreenProps {
  onBack: () => void;
}

export default function AISummaryScreen({ onBack }: AISummaryScreenProps) {
  const [yesterdaySummary, setYesterdaySummary] = useState("");
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [geminiApiKey, setGeminiApiKey] = useState<string>("");
  const [yesterdayDate, setYesterdayDate] = useState("");
  const [userId, setUserId] = useState<string>("");
  const [todayTasks, setTodayTasks] = useState<Task[]>([]);
  const [previousSummaries, setPreviousSummaries] = useState<any[]>([]);
  const [loadingSummaries, setLoadingSummaries] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [todayTasksSummary, setTodayTasksSummary] = useState<string>("");
  const [generatingTodaySummary, setGeneratingTodaySummary] = useState(false);
  const [lastTaskHash, setLastTaskHash] = useState<string>("");
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    initializeGemini();
    initializeUserId();
    setYesterdayDate(getYesterdayDate());
  }, []);

  // Separate useEffect to ensure userId is set before loading data
  useEffect(() => {
    if (userId && !isInitialized) {
      loadYesterdaySummary();
      loadTodayTasks();
      loadPreviousSummaries();
      setIsInitialized(true);
    }
  }, [userId, isInitialized]);

  // Listen for task changes and regenerate summary if needed
  useEffect(() => {
    if (isInitialized && userId && todayTasks.length > 0) {
      checkAndRegenerateSummaryIfNeeded();
    }
  }, [todayTasks, isInitialized, userId]);

  // TODO: Re-enable periodic checking when task_hash column is added
  // For now, we only check when tasks state changes or manually

  const initializeGemini = () => {
    const apiKey = CONFIG.GEMINI.API_KEY;
    console.log("🔍 Gemini API Key check:");
    console.log("API Key exists:", !!apiKey);
    console.log("API Key length:", apiKey ? apiKey.length : 0);
    console.log(
      "API Key starts with:",
      apiKey ? apiKey.substring(0, 20) + "..." : "None"
    );

    if (apiKey && apiKey !== "your_gemini_api_key_here") {
      console.log("✅ Gemini API key configured");
      setGeminiApiKey(apiKey);
    } else {
      console.log("❌ Gemini API key not properly configured");
    }
  };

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

  const getYesterdayDate = () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return yesterday.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  // Generate a hash of tasks to detect changes
  const generateTaskHash = (tasks: Task[]): string => {
    if (!tasks || tasks.length === 0) return "no_tasks";

    // Create a hash based on task count, text, and completion status
    const taskData = tasks
      .map((task) => ({
        id: task.id,
        text: task.text,
        completed: task.completed,
      }))
      .sort((a, b) => a.id.localeCompare(b.id)); // Sort for consistent hashing

    return JSON.stringify(taskData);
  };

  // Check if tasks have actually changed
  const haveTasksChanged = (currentTasks: Task[]): boolean => {
    const currentHash = generateTaskHash(currentTasks);
    const changed = currentHash !== lastTaskHash;

    if (changed) {
      console.log("🔄 Tasks changed detected:");
      console.log("  Previous hash:", lastTaskHash.substring(0, 50) + "...");
      console.log("  Current hash:", currentHash.substring(0, 50) + "...");
    } else {
      console.log("✅ No task changes detected");
    }

    return changed;
  };

  // Check if we need to regenerate summary based on task changes
  const checkAndRegenerateSummaryIfNeeded = async () => {
    if (!userId || !geminiApiKey) return;

    console.log("🔍 Checking if summary needs regeneration...");

    // Check if we have an existing summary in Supabase
    const today = new Date().toDateString();
    const todaySummaryDate = `today_${today}`;

    try {
      const { data, error } = await supabase
        .from("summaries")
        .select("*")
        .eq("user_id", userId)
        .eq("date", todaySummaryDate)
        .single();

      if (data && !error) {
        console.log("✅ Found existing summary in Supabase");

        // For now, always use existing summary if found (since we don't have task_hash)
        // TODO: Add task_hash column to enable smart change detection
        console.log("📝 Using existing summary from Supabase");
        setTodayTasksSummary(data.summary);
        return;
      } else {
        console.log("🔄 No existing summary found, generating new one...");
        await generateTodayTasksSummary();
      }
    } catch (error) {
      console.error("❌ Error checking existing summary:", error);
      // Fallback to generating new summary
      await generateTodayTasksSummary();
    }
  };

  const loadTodayTasks = async () => {
    console.log("🔄 loadTodayTasks called - loading tasks from storage...");

    // Safety check: don't proceed if userId is not set
    if (!userId) {
      console.log("⚠️ userId not set yet, skipping loadTodayTasks");
      return;
    }

    try {
      const today = new Date().toDateString();
      const storedTasks = await AsyncStorage.getItem(
        `${CONFIG.STORAGE_KEYS.TASKS_PREFIX}${today}`
      );

      if (storedTasks) {
        const parsedTasks = JSON.parse(storedTasks);
        console.log(`✅ Loaded ${parsedTasks.length} tasks from storage`);
        setTodayTasks(parsedTasks);
      } else {
        console.log("📝 No tasks found for today");
        setTodayTasks([]);
        setTodayTasksSummary("No tasks for today yet.");
      }
    } catch (error) {
      console.error("❌ Error loading today's tasks:", error);
      setTodayTasks([]);
      setTodayTasksSummary("Error loading tasks.");
    }
  };

  const loadPreviousSummaries = async () => {
    try {
      setLoadingSummaries(true);
      const today = new Date().toDateString();
      const todaySummaryDate = `today_${today}`;

      const { data, error } = await supabase
        .from("summaries")
        .select("*")
        .eq("user_id", userId)
        .neq("date", todaySummaryDate) // Exclude today's summary
        .order("date", { ascending: false });

      if (error) {
        console.error("Error loading previous summaries:", error);
        return;
      }

      setPreviousSummaries(data || []);
    } catch (error) {
      console.error("Error loading previous summaries:", error);
    } finally {
      setLoadingSummaries(false);
    }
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

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      loadTodayTasks(),
      loadPreviousSummaries(),
      checkAndRegenerateSummaryIfNeeded(),
    ]);
    setRefreshing(false);
  };

  const forceRegenerateSummary = async () => {
    console.log("🔄 Force regenerating summary...");
    setTodayTasksSummary(""); // Clear existing summary to trigger regeneration
    await generateTodayTasksSummary();
  };

  // Function to manually check for task changes and regenerate if needed
  const checkForTaskChanges = async () => {
    console.log("🔍 Manually checking for task changes...");
    await checkAndRegenerateSummaryIfNeeded();
  };

  const loadYesterdaySummary = async () => {
    try {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayKey = yesterday.toDateString();

      // First, try to get summary from Supabase
      if (userId) {
        const { data, error } = await supabase
          .from("summaries")
          .select("*")
          .eq("user_id", userId)
          .eq("date", yesterdayKey)
          .single();

        if (data && !error) {
          console.log("✅ Found yesterday's summary in Supabase");
          setYesterdaySummary(data.summary);
          return;
        }
      }

      // If not in Supabase, check local storage
      const storedSummary = await AsyncStorage.getItem(
        `${CONFIG.STORAGE_KEYS.SUMMARY_PREFIX}${yesterdayKey}`
      );

      if (storedSummary) {
        console.log("✅ Found yesterday's summary in local storage");
        setYesterdaySummary(storedSummary);
      } else {
        console.log("🔄 No existing summary found, generating new one...");
        // Only generate if we don't have any existing summary
        generateYesterdaySummary();
      }
    } catch (error) {
      console.error("Error loading summary:", error);
    }
  };

  const generateYesterdaySummary = async () => {
    if (!geminiApiKey) {
      setYesterdaySummary("Yesterday's work summary will appear here.");
      return;
    }

    try {
      setIsGeneratingSummary(true);
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayKey = yesterday.toDateString();

      const yesterdayTasks = await AsyncStorage.getItem(
        `${CONFIG.STORAGE_KEYS.TASKS_PREFIX}${yesterdayKey}`
      );

      if (!yesterdayTasks) {
        setYesterdaySummary("No previous day data found.");
        return;
      }

      const tasks = yesterdayTasks ? JSON.parse(yesterdayTasks) : [];

      const prompt = `Summarize yesterday's work in 2-3 sentences. Focus on accomplishments and key insights. Keep it concise and inspiring.

 Tasks completed: ${tasks
   .filter((t: Task) => t.completed)
   .map((t: Task) => t.text)
   .join(", ")}

 Summary:`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${CONFIG.GEMINI.MODEL}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-goog-api-key": geminiApiKey,
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: prompt,
                  },
                ],
              },
            ],
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`Gemini API error: ${response.status}`);
      }

      const result = await response.json();
      const summary =
        result.candidates?.[0]?.content?.parts?.[0]?.text ||
        "Unable to generate summary.";
      setYesterdaySummary(summary);

      // Save to Supabase
      try {
        console.log("🔍 Attempting to save to Supabase...");
        console.log("Data being inserted:", {
          user_id: userId,
          date: yesterdayKey,
          summary: summary,
          tasks_completed: tasks
            .filter((t: Task) => t.completed)
            .map((t: Task) => t.text),
        });

        const { data, error } = await supabase.from("summaries").insert({
          user_id: userId,
          date: yesterdayKey,
          summary: summary,
          tasks_completed: tasks
            .filter((t: Task) => t.completed)
            .map((t: Task) => t.text),
        });

        if (error) {
          console.error("❌ Supabase insert error:", error);
          console.error("Error details:", JSON.stringify(error, null, 2));
        } else {
          console.log("✅ Successfully saved to Supabase:", data);
        }
      } catch (error) {
        console.error("❌ Exception during Supabase save:", error);
      }

      // Also save locally for offline access
      await AsyncStorage.setItem(
        `${CONFIG.STORAGE_KEYS.SUMMARY_PREFIX}${yesterdayKey}`,
        summary
      );
    } catch (error) {
      console.error("Error generating summary:", error);
      setYesterdaySummary(
        "Error generating summary. Please check your API key."
      );
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const generateTodayTasksSummary = async () => {
    if (!geminiApiKey || !userId) return;

    // Prevent multiple simultaneous calls
    if (generatingTodaySummary) {
      console.log("⚠️ Already generating summary, skipping duplicate call");
      return;
    }

    setGeneratingTodaySummary(true);
    try {
      if (todayTasks.length > 0) {
        const completedTasks = todayTasks.filter(
          (task: Task) => task.completed
        );
        const incompleteTasks = todayTasks.filter(
          (task: Task) => !task.completed
        );

        const prompt = `Based on these tasks for today, provide a brief, insightful summary (max ${
          CONFIG.GEMINI.MAX_TOKENS
        } words):

Tasks Completed: ${completedTasks.map((t: Task) => t.text).join(", ")}
Tasks Pending: ${incompleteTasks.map((t: Task) => t.text).join(", ")}

Focus on progress made, current status, and what's ahead. Keep it motivating and clear.`;

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${CONFIG.GEMINI.MODEL}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-goog-api-key": geminiApiKey,
            },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: prompt,
                    },
                  ],
                },
              ],
            }),
          }
        );

        if (!response.ok) {
          throw new Error(`Gemini API error: ${response.status}`);
        }

        const result = await response.json();
        const summary =
          result.candidates?.[0]?.content?.parts?.[0]?.text ||
          "Unable to generate summary";
        setTodayTasksSummary(summary);

        // Save today's summary to Supabase for future use
        if (userId) {
          try {
            const today = new Date().toDateString();
            // Use a special date format to distinguish today's summary from previous days
            const todaySummaryDate = `today_${today}`;

            const { error } = await supabase.from("summaries").insert({
              user_id: userId,
              date: todaySummaryDate,
              summary: summary,
              tasks_completed: completedTasks.map((t: Task) => t.text),
              // TODO: Add task_hash column to enable smart change detection
            });

            if (error) {
              console.error(
                "❌ Error saving today's summary to Supabase:",
                error
              );
            } else {
              console.log("✅ Today's summary saved to Supabase");
            }
          } catch (error) {
            console.error("❌ Exception saving today's summary:", error);
          }
        }
      } else {
        setTodayTasksSummary("No tasks for today yet.");
      }
    } catch (error) {
      console.error("Error generating today's summary:", error);
      setTodayTasksSummary("Error generating summary. Please try again.");
    } finally {
      setGeneratingTodaySummary(false);
    }
  };

  return (
    <LinearGradient
      colors={CONFIG.UI.GRADIENT_COLORS as [string, string]}
      style={styles.container}
    >
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AI Summary</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Yesterday's Date */}
        <View style={styles.dateContainer}>
          <Text style={styles.dateLabel}>Yesterday</Text>
          <Text style={styles.dateText}>{yesterdayDate}</Text>
        </View>

        {/* Summary Box */}
        <View style={styles.summaryContainer}>
          <View style={styles.summaryHeader}>
            <Text style={styles.summaryTitle}>🤖 AI Reflection</Text>
            {geminiApiKey && (
              <TouchableOpacity
                style={styles.refreshButton}
                onPress={generateYesterdaySummary}
                disabled={isGeneratingSummary}
              >
                <Text style={styles.refreshButtonText}>🔄</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.summaryBox}>
            {isGeneratingSummary ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="white" />
                <Text style={styles.loadingText}>Generating AI summary...</Text>
              </View>
            ) : (
              <Text style={styles.summaryText}>
                {yesterdaySummary || "Loading..."}
              </Text>
            )}
          </View>
        </View>

        {/* Today's Tasks Summary Section */}
        <View style={styles.todayTasksContainer}>
          <View style={styles.todayTasksHeader}>
            <Text style={styles.todayTasksTitle}>📋 Today's Tasks Summary</Text>
            <View style={styles.todayTasksButtons}>
              <TouchableOpacity
                style={styles.refreshTasksButton}
                onPress={checkForTaskChanges}
                disabled={generatingTodaySummary}
              >
                <Text style={styles.refreshTasksButtonText}>📋</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.refreshTasksButton}
                onPress={forceRegenerateSummary}
                disabled={generatingTodaySummary}
              >
                <Text style={styles.refreshTasksButtonText}>🔄</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.summaryBox}>
            {generatingTodaySummary ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="white" />
                <Text style={styles.loadingText}>
                  Generating today's summary...
                </Text>
              </View>
            ) : (
              <Text style={styles.summaryText}>
                {todayTasksSummary || "Loading today's summary..."}
              </Text>
            )}
          </View>
        </View>

        {/* Previous Summaries Section */}
        <View style={styles.previousSummariesContainer}>
          <View style={styles.previousSummariesHeader}>
            <Text style={styles.previousSummariesTitle}>
              📚 Previous Summaries
            </Text>
            <TouchableOpacity
              style={styles.refreshSummariesButton}
              onPress={loadPreviousSummaries}
            >
              <Text style={styles.refreshSummariesButtonText}>🔄</Text>
            </TouchableOpacity>
          </View>
          {loadingSummaries ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color="white" />
              <Text style={styles.loadingText}>Loading summaries...</Text>
            </View>
          ) : previousSummaries.length > 0 ? (
            previousSummaries.map((summary) => (
              <View key={summary.id} style={styles.summaryCard}>
                <View style={styles.summaryCardHeader}>
                  <Text style={styles.summaryCardDate}>
                    {formatDate(summary.date)}
                  </Text>
                  <Text style={styles.summaryCardTime}>
                    {new Date(summary.created_at).toLocaleTimeString("en-US", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </Text>
                </View>
                <Text style={styles.summaryCardText}>{summary.summary}</Text>
                {summary.tasks_completed &&
                  summary.tasks_completed.length > 0 && (
                    <View style={styles.tasksSection}>
                      <Text style={styles.tasksTitle}>✅ Completed Tasks:</Text>
                      {summary.tasks_completed.map(
                        (task: string, index: number) => (
                          <Text key={index} style={styles.taskItemText}>
                            • {task}
                          </Text>
                        )
                      )}
                    </View>
                  )}
              </View>
            ))
          ) : (
            <Text style={styles.noSummariesText}>
              No previous summaries yet. Start using the app daily to see your
              AI reflections!
            </Text>
          )}
        </View>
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
  dateContainer: {
    alignItems: "center",
    marginBottom: 30,
  },
  dateLabel: {
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.8)",
    marginBottom: 8,
  },
  dateText: {
    fontSize: 24,
    fontWeight: "600",
    color: "white",
  },
  summaryContainer: {
    marginBottom: 30,
  },
  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  summaryTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "white",
  },
  refreshButton: {
    padding: 8,
  },
  refreshButtonText: {
    fontSize: 20,
  },
  summaryBox: {
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 16,
    padding: 20,
    minHeight: 120,
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 20,
  },
  loadingText: {
    color: "white",
    fontSize: 16,
    marginTop: 16,
  },
  summaryText: {
    color: "white",
    fontSize: 16,
    lineHeight: 24,
  },
  // Today's Tasks Section
  todayTasksContainer: {
    marginBottom: 30,
  },
  todayTasksHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  todayTasksButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  todayTasksTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "white",
  },
  refreshTasksButton: {
    padding: 8,
  },
  refreshTasksButtonText: {
    fontSize: 20,
  },
  taskItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  taskCheckbox: {
    fontSize: 20,
    marginRight: 16,
  },
  taskText: {
    flex: 1,
    color: "white",
    fontSize: 16,
    lineHeight: 22,
  },
  completedTaskText: {
    textDecorationLine: "line-through",
    opacity: 0.6,
    color: "rgba(255, 255, 255, 0.7)",
  },
  noTasksText: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 16,
    textAlign: "center",
    fontStyle: "italic",
  },

  // Previous Summaries Section
  previousSummariesContainer: {
    marginBottom: 30,
  },
  previousSummariesHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  previousSummariesTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "white",
  },
  refreshSummariesButton: {
    padding: 8,
  },
  refreshSummariesButtonText: {
    fontSize: 20,
  },
  summaryCard: {
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  summaryCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  summaryCardDate: {
    fontSize: 18,
    fontWeight: "600",
    color: "white",
  },
  summaryCardTime: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.7)",
  },
  summaryCardText: {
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
  taskItemText: {
    color: "rgba(255, 255, 255, 0.9)",
    fontSize: 14,
    lineHeight: 20,
    marginLeft: 8,
  },
  noSummariesText: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 16,
    textAlign: "center",
    fontStyle: "italic",
    lineHeight: 24,
  },
});
