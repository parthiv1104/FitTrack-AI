import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react-native";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { Badge } from "../components/ui/Badge";
import { Card } from "../components/ui/Card";
import { ScreenContainer } from "../components/ui/ScreenContainer";
import { COLORS, SPACING } from "../constants/theme";
import { subscriptionsApi } from "../services/fitnessApi";

export default function SubscriptionScreen() {
  const subQuery = useQuery({
    queryKey: ["subscription-me"],
    queryFn: subscriptionsApi.getMe,
  });

  const data = subQuery.data;

  return (
    <ScreenContainer>
      <Card elevated style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.title}>Current Plan</Text>
          <Badge label={(data?.tier ?? "free").toUpperCase()} tone="lime" />
        </View>
        <Text style={styles.usage}>
          AI Coach Usage Today: {data?.ai_requests_today ?? 0} / {data?.ai_daily_limit ?? 5}
        </Text>
        <Text style={styles.note}>{data?.billing_status}</Text>
      </Card>

      {(data?.plans ?? []).map((plan) => {
        const isCurrent = plan.tier === data?.tier;
        return (
          <Card
            key={plan.tier}
            style={isCurrent ? { ...styles.card, ...styles.activePlan } : styles.card}
          >
            <View style={styles.rowBetween}>
              <Text style={styles.planName}>{plan.name}</Text>
              <Text style={styles.price}>
                {plan.price_monthly_inr === 0 ? "Free" : `₹${plan.price_monthly_inr}/mo`}
              </Text>
            </View>
            {plan.features.map((f) => (
              <View key={f} style={styles.featureRow}>
                <Check color={COLORS.primary} size={15} />
                <Text style={styles.featureText}>{f}</Text>
              </View>
            ))}
          </Card>
        );
      })}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: SPACING.md },
  activePlan: { borderColor: COLORS.primary },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  title: { color: COLORS.textPrimary, fontSize: 18, fontWeight: "800" },
  usage: { color: COLORS.primary, fontSize: 14, fontWeight: "700", marginBottom: 4 },
  note: { color: COLORS.textSecondary, fontSize: 12 },
  planName: { color: COLORS.textPrimary, fontSize: 18, fontWeight: "800" },
  price: { color: COLORS.primary, fontSize: 16, fontWeight: "800" },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  featureText: { color: COLORS.textSecondary, fontSize: 13 },
});
