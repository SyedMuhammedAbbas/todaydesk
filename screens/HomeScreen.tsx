import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import DraggableFlatList, {
  RenderItemParams,
} from "react-native-draggable-flatlist";
import CONFIG from "../config";

interface Task {
  id: string;
  text: string;
  completed: boolean;
  createdAt: Date;
  order: number; // Add order for drag & drop
}

interface HomeScreenProps {
  onShowAISummary: () => void;
}

export default function HomeScreen({ onShowAISummary }: HomeScreenProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTask, setNewTask] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const today = new Date().toDateString();
      const storedTasks = await AsyncStorage.getItem(
        `${CONFIG.STORAGE_KEYS.TASKS_PREFIX}${today}`
      );

      if (storedTasks) {
        const parsedTasks = JSON.parse(storedTasks);
        // Add order property to existing tasks if missing
        const tasksWithOrder = parsedTasks.map((task: Task, index: number) => ({
          ...task,
          order: task.order !== undefined ? task.order : index,
        }));
        setTasks(tasksWithOrder);
      }
    } catch (error) {
      console.error("Error loading data:", error);
    }
  };

  const saveData = async () => {
    try {
      const today = new Date().toDateString();
      await AsyncStorage.setItem(
        `${CONFIG.STORAGE_KEYS.TASKS_PREFIX}${today}`,
        JSON.stringify(tasks)
      );
    } catch (error) {
      console.error("Error saving data:", error);
    }
  };

  const addTask = () => {
    if (newTask.trim()) {
      const task: Task = {
        id: Date.now().toString(),
        text: newTask.trim(),
        completed: false,
        createdAt: new Date(),
        order: tasks.length, // Set initial order
      };
      const updatedTasks = [...tasks, task];
      console.log("Adding task:", task);
      console.log("Updated tasks:", updatedTasks);
      setTasks(updatedTasks);
      setNewTask("");
      saveData();
    }
  };

  const toggleTask = (id: string) => {
    const updatedTasks = tasks.map((task) =>
      task.id === id ? { ...task, completed: !task.completed } : task
    );
    setTasks(updatedTasks);
    saveData();
  };

  const deleteTask = (id: string) => {
    Alert.alert("Delete Task", "Are you sure you want to delete this task?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          const updatedTasks = tasks.filter((task) => task.id !== id);
          setTasks(updatedTasks);
          saveData();
        },
      },
    ]);
  };

  const handleDragEnd = ({ data }: { data: Task[] }) => {
    // Update order property for each task
    const updatedTasks = data.map((task, index) => ({
      ...task,
      order: index,
    }));
    setTasks(updatedTasks);
    saveData();
  };

  return (
    <LinearGradient
      colors={CONFIG.UI.GRADIENT_COLORS as [string, string]}
      style={styles.container}
    >
      <StatusBar style="light" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <Text style={styles.title}>TodayDesk</Text>
            <TouchableOpacity
              style={styles.headerAISummaryButton}
              onPress={onShowAISummary}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={[
                  "rgba(255, 255, 255, 0.25)",
                  "rgba(255, 255, 255, 0.15)",
                ]}
                style={styles.headerButtonGradient}
              >
                <Text style={styles.headerButtonText}>🤖</Text>
                <Text style={styles.headerButtonLabel}>Summary</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
          <Text style={styles.subtitle}>
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </Text>
        </View>

        {/* Today's Tasks */}
        <View style={[styles.section, { flex: 1 }]}>
          <Text style={styles.sectionTitle}>Today's Tasks</Text>

          {/* Add Task Input */}
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.taskInput}
              placeholder="Add a new task..."
              placeholderTextColor="#999"
              value={newTask}
              onChangeText={setNewTask}
              onSubmitEditing={addTask}
              returnKeyType="done"
            />
            <TouchableOpacity
              style={styles.addButton}
              onPress={addTask}
              activeOpacity={0.7}
            >
              <LinearGradient
                colors={[
                  "rgba(255, 255, 255, 0.3)",
                  "rgba(255, 255, 255, 0.1)",
                ]}
                style={styles.addButtonGradient}
              >
                <View style={styles.addButtonIcon}>
                  <Text style={styles.addButtonText}>+</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Draggable Tasks List */}
          {tasks.length > 0 ? (
            <>
              <DraggableFlatList
                data={tasks.sort((a, b) => a.order - b.order)}
                onDragEnd={handleDragEnd}
                keyExtractor={(item) => item.id}
                scrollEnabled={true}
                renderItem={({
                  item,
                  drag,
                  isActive,
                }: RenderItemParams<Task>) => (
                  <TouchableOpacity
                    onLongPress={drag}
                    disabled={isActive}
                    style={[
                      styles.taskItem,
                      isActive && styles.taskItemDragging,
                    ]}
                    activeOpacity={0.8}
                  >
                    <TouchableOpacity
                      style={styles.taskCheckbox}
                      onPress={() => toggleTask(item.id)}
                    >
                      <Text style={styles.checkboxText}>
                        {item.completed ? "✓" : "○"}
                      </Text>
                    </TouchableOpacity>
                    <Text
                      style={[
                        styles.taskText,
                        item.completed && styles.completedTaskText,
                      ]}
                    >
                      {item.text}
                    </Text>
                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => deleteTask(item.id)}
                    >
                      <Text style={styles.deleteButtonText}>×</Text>
                    </TouchableOpacity>
                    <View style={styles.dragHandle}>
                      <View style={styles.dragDots}>
                        <View style={styles.dragDot} />
                        <View style={styles.dragDot} />
                        <View style={styles.dragDot} />
                      </View>
                    </View>
                  </TouchableOpacity>
                )}
                contentContainerStyle={{
                  paddingBottom: 150, // Increased padding to ensure last item is fully visible
                }}
              />
            </>
          ) : (
            <Text style={styles.emptyText}>
              No tasks yet. Add your first task above!
            </Text>
          )}
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  taskItemDragging: {
    opacity: 0.9,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 12,
    zIndex: 1000,
  },
  dragHandle: {
    marginLeft: 16,
    paddingHorizontal: 12,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.08)",
    borderRadius: 12,
    paddingVertical: 8,
    minWidth: 44,
    minHeight: 44,
  },
  dragDots: {
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },
  dragDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    marginVertical: 1,
  },

  header: {
    alignItems: "flex-start",
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 20,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    marginBottom: 8,
  },
  headerAISummaryButton: {
    borderRadius: 16,
    overflow: "hidden",
  },
  headerButtonBlur: {
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.4)",
  },
  headerButtonGradient: {
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  headerButtonText: {
    fontSize: 16,
    marginRight: 6,
    textShadowColor: "rgba(0, 0, 0, 0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  headerButtonLabel: {
    color: "white",
    fontSize: 12,
    fontWeight: "600",
    textShadowColor: "rgba(0, 0, 0, 0.6)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    letterSpacing: 0.2,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "white",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.8)",
  },
  section: {
    marginBottom: 30,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "white",
    marginBottom: 15,
  },
  inputContainer: {
    flexDirection: "row",
    marginBottom: 20,
  },
  taskInput: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    marginRight: 12,
  },
  addButton: {
    borderRadius: 16,
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
    overflow: "hidden",
  },
  addButtonGradient: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
  },
  addButtonIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  addButtonText: {
    color: "#667eea",
    fontSize: 28,
    fontWeight: "bold",
    lineHeight: 32,
  },
  taskItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  taskCheckbox: {
    marginRight: 12,
  },
  checkboxText: {
    fontSize: 20,
    color: "#333",
  },
  taskText: {
    flex: 1,
    fontSize: 16,
    color: "#333",
    lineHeight: 22,
  },
  completedTaskText: {
    textDecorationLine: "line-through",
    opacity: 0.6,
    color: "#666",
  },
  deleteButton: {
    marginLeft: 16,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  deleteButtonText: {
    fontSize: 20,
    color: "#666",
  },
  emptyText: {
    flex: 1,
    marginTop: 100,
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 16,
    textAlign: "center",
    fontStyle: "italic",
  },
});
