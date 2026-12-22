import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, Send, Sparkles } from "lucide-react-native";
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { ScreenContainer } from "../../components/ui/ScreenContainer";
import { COLORS, RADIUS, SPACING } from "../../constants/theme";
import { extractApiError } from "../../services/api";
import { aiCoachApi } from "../../services/fitnessApi";

const QUICK_PROMPTS = [
  { label: "Analyze Workouts", kind: "workout_analysis", prompt: "Analyze my recent workout progression and suggest improvements." },
  { label: "Protein Gap", kind: "nutrition_gap", prompt: "Check my protein consumption today and suggest vegetarian options to hit my target." },
  { label: "Weekly Report", kind: "weekly_report", prompt: "Generate a concise weekly fitness and nutrition report based on my logged data." },
];

export default function AiCoachTabScreen() {
  const queryClient = useQueryClient();
  const [prompt, setPrompt] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const chatQuery = useQuery({
    queryKey: ["ai-coach-history"],
    queryFn: aiCoachApi.getHistory,
  });

  const askMutation = useMutation({
    mutationFn: ({ text, kind }: { text: string; kind: string }) =>
      aiCoachApi.ask(text, kind),
    onSuccess: () => {
      setPrompt("");
      setErrorMsg(null);
      queryClient.invalidateQueries({ queryKey: ["ai-coach-history"] });
    },
    onError: (err) => {
      setErrorMsg(extractApiError(err));
    },
  });

  const usage = chatQuery.data?.usage;
  const history = chatQuery.data?.history ?? [];

  const handleSend = () => {
    const trimmed = prompt.trim();
    if (!trimmed || askMutation.isPending) return;
    askMutation.mutate({ text: trimmed, kind: "chat" });
  };

  return (
    <ScreenContainer scrollable={false}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Bot color={COLORS.primary} size={24} />
          <Text style={styles.title}>AI Coach</Text>
        </View>
        {usage ? (
          <Badge
            label={`${usage.used_today}/${usage.daily_limit} • ${usage.tier}`}
            tone="lime"
          />
        ) : null}
      </View>

      <Text style={styles.disclaimer}>
        Powered by Gemini via secure backend. Provides fitness & nutrition guidance, not medical advice.
      </Text>

      {/* Quick Prompts */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chipsContent}
      >
        {QUICK_PROMPTS.map((q) => (
          <Pressable
            key={q.label}
            onPress={() => askMutation.mutate({ text: q.prompt, kind: q.kind })}
            style={styles.quickChip}
          >
            <Sparkles color={COLORS.primary} size={13} />
            <Text style={styles.quickChipText}>{q.label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {errorMsg ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}

      <ScrollView
        style={styles.messages}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        {history.length === 0 ? (
          <Card>
            <Text style={styles.emptyTitle}>Ask FitTrack AI anything</Text>
            <Text style={styles.emptyBody}>
              Your coach automatically reads your validated profile, recent workouts, and today&apos;s macro intake to give tailored recommendations.
            </Text>
          </Card>
        ) : (
          history.map((item) => (
            <View key={item.id} style={styles.exchange}>
              <View style={styles.userBubble}>
                <Text style={styles.userText}>{item.prompt}</Text>
              </View>
              <Card style={styles.aiBubble}>
                <Text style={styles.aiText}>{item.response_text}</Text>
              </Card>
            </View>
          ))
        )}
      </ScrollView>

      {/* Input Bar */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Ask about workouts, protein, or recovery..."
          placeholderTextColor={COLORS.textMuted}
          value={prompt}
          onChangeText={setPrompt}
          multiline
        />
        <Pressable
          onPress={handleSend}
          disabled={askMutation.isPending}
          style={[styles.sendBtn, askMutation.isPending && { opacity: 0.5 }]}
        >
          <Send color={COLORS.background} size={18} />
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 24,
    fontWeight: "800",
  },
  disclaimer: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginBottom: SPACING.sm,
  },
  chipsScroll: {
    maxHeight: 42,
    marginBottom: SPACING.sm,
  },
  chipsContent: {
    gap: 8,
    alignItems: "center",
  },
  quickChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  quickChipText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: "600",
  },
  errorBox: {
    backgroundColor: COLORS.warningMuted,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  errorText: {
    color: COLORS.warning,
    fontSize: 12,
    fontWeight: "600",
  },
  messages: {
    flex: 1,
  },
  messagesContent: {
    paddingBottom: SPACING.md,
    gap: SPACING.md,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 6,
  },
  emptyBody: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  exchange: {
    gap: 8,
  },
  userBubble: {
    alignSelf: "flex-end",
    backgroundColor: COLORS.primaryMuted,
    borderColor: COLORS.primary,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    maxWidth: "85%",
  },
  userText: {
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  aiBubble: {
    alignSelf: "flex-start",
    width: "100%",
  },
  aiText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    lineHeight: 21,
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: SPACING.sm,
  },
  input: {
    flex: 1,
    minHeight: 46,
    maxHeight: 100,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
});
