import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icon";
import { Loading } from "@/components/loading";
import { Retry } from "@/components/match/h2h-tab";
import { Crest } from "@/components/matches/crest";
import { LeagueLogo } from "@/components/matches/league-logo";
import { ThemedText } from "@/components/themed-text";
import { ACCENT, Spacing } from "@/constants/theme";
import { ListAd } from "@/features/ads/ListAd";
import { withLongListAd } from "@/features/ads/placement";
import {
  absenceDays,
  dateLabel,
  duration,
  groupTrophies,
  seasonLabel,
  statGroups,
  sum,
} from "@/features/player/format";
import {
  usePlayerAbsences,
  usePlayerCareer,
  usePlayerStats,
  usePlayerTransfers,
  usePlayerTrophies,
} from "@/features/player/usePlayer";
import { useTheme } from "@/hooks/use-theme";

import { Select } from "./select";

const openTeam = (id: number) =>
  router.push({ pathname: "/team/[id]", params: { id: String(id) } });

/** Loading, failure and emptiness, the same for every view. */
function States({
  query,
  empty,
  children,
}: {
  query: {
    isPending: boolean;
    isError: boolean;
    refetch: () => unknown;
    data: unknown;
  };
  empty: string | null;
  children: React.ReactNode;
}) {
  if (query.isPending) return <Loading />;
  if (query.isError) return <Retry onPress={() => void query.refetch()} />;
  if (empty) return <ThemedText themeColor="textSecondary">{empty}</ThemedText>;
  return <>{children}</>;
}

/**
 * All-time goals, assists and appearances over every season. Reading a career takes the server one read
 * per season, so it waits for a tap instead of loading with the screen.
 */
function CareerCard({ id }: { id: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [asked, setAsked] = useState(false);
  const q = usePlayerCareer(id, asked);
  const career = q.data;

  if (!asked) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => setAsked(true)}
        style={[styles.card, styles.line, { backgroundColor: theme.backgroundElement }]}
      >
        <View style={{ flex: 1 }}>
          <ThemedText type="smallBold">{t("player.allTime")}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t("player.allTimeHint")}
          </ThemedText>
        </View>
        <ThemedText type="linkPrimary">{t("player.allTimeShow")}</ThemedText>
      </Pressable>
    );
  }

  return (
    <View style={[styles.card, styles.padded, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="smallBold">{t("player.allTime")}</ThemedText>
      {q.isPending ? (
        <Loading />
      ) : q.isError || !career ? (
        <Retry onPress={() => void q.refetch()} />
      ) : career.seasons.length === 0 ? (
        <ThemedText themeColor="textSecondary">{t("player.noStats")}</ThemedText>
      ) : (
        <>
          <View style={styles.totals}>
            {(
              [
                ["goals", career.totals.goals],
                ["assists", career.totals.assists],
                ["appearances", career.totals.appearances],
              ] as const
            ).map(([k, v]) => (
              <View key={k} style={[styles.total, { backgroundColor: theme.background }]}>
                <ThemedText type="small" themeColor="textSecondary">
                  {t(`player.s_${k}`)}
                </ThemedText>
                <ThemedText type="subtitle">{v.toLocaleString("en-GB")}</ThemedText>
              </View>
            ))}
          </View>
          <ThemedText type="smallBold" style={{ paddingTop: Spacing.two }}>
            {t("player.allTimeBySeason")}
          </ThemedText>
          {career.seasons.map((y) => (
            <View key={y.season} style={styles.fact}>
              <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
                {seasonLabel(y.season)}
              </ThemedText>
              {(
                [
                  ["apps", y.appearances],
                  ["goals", y.goals],
                  ["ast", y.assists],
                ] as const
              ).map(([k, v]) => (
                <View key={k} style={styles.mini}>
                  <ThemedText type="smallBold">{v}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" style={styles.miniLabel}>
                    {t(`player.m_${k}`)}
                  </ThemedText>
                </View>
              ))}
            </View>
          ))}
          <ThemedText type="small" themeColor="textSecondary" style={{ paddingTop: Spacing.one }}>
            {t("player.allTimeNote")}
          </ThemedText>
        </>
      )}
    </View>
  );
}

/** Statistics: all-time first, then pick a season; totals, then each competition, opening to its full detail. */
export function StatsView({ id }: { id: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [season, setSeason] = useState<number | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const q = usePlayerStats(id, season, true);
  const data = q.data;

  return (
    <States
      query={q}
      empty={data && data.seasons.length === 0 ? t("player.noStats") : null}
    >
      {data ? (
        <View style={styles.stack}>
          <CareerCard id={id} />
          <Select
            label={t("player.season")}
            options={[...data.seasons]
              .reverse()
              .map((y) => ({ id: y, label: seasonLabel(y) }))}
            value={data.season ?? 0}
            onChange={(y) => {
              setSeason(y);
              setOpen(null);
            }}
          />
          {data.lines.length === 0 ? (
            <ThemedText themeColor="textSecondary">
              {t("player.noAppearances", {
                season: data.season ? seasonLabel(data.season) : "",
              })}
            </ThemedText>
          ) : (
            <>
              <View style={styles.totals}>
                {(
                  [
                    ["appearances", sum(data.lines, (l) => l.appearances)],
                    ["goals", sum(data.lines, (l) => l.goals)],
                    ["assists", sum(data.lines, (l) => l.assists)],
                    ["minutes", sum(data.lines, (l) => l.minutes)],
                  ] as const
                ).map(([k, v]) => (
                  <View
                    key={k}
                    style={[
                      styles.total,
                      { backgroundColor: theme.backgroundElement },
                    ]}
                  >
                    <ThemedText type="small" themeColor="textSecondary">
                      {t(`player.s_${k}`)}
                    </ThemedText>
                    <ThemedText type="subtitle">
                      {v.toLocaleString("en-GB")}
                    </ThemedText>
                  </View>
                ))}
              </View>
              {data.lines.map((l) => {
                const key = `${l.league.id}-${l.team.id}`;
                const isOpen = open === key;
                return (
                  <View
                    key={key}
                    style={[
                      styles.card,
                      { backgroundColor: theme.backgroundElement },
                    ]}
                  >
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ expanded: isOpen }}
                      onPress={() => setOpen(isOpen ? null : key)}
                      style={styles.line}
                    >
                      <LeagueLogo id={l.league.id} size={28} />
                      <View style={{ flex: 1 }}>
                        <ThemedText type="smallBold" numberOfLines={1}>
                          {l.league.name}
                        </ThemedText>
                        <View style={styles.inline}>
                          <Crest id={l.team.id} size={14} />
                          <ThemedText
                            type="small"
                            themeColor="textSecondary"
                            numberOfLines={1}
                            style={{ flexShrink: 1 }}
                          >
                            {l.team.name}
                          </ThemedText>
                        </View>
                      </View>
                      {(
                        [
                          ["apps", l.appearances],
                          ["goals", l.goals],
                          ["ast", l.assists],
                        ] as const
                      ).map(([k, v]) => (
                        <View key={k} style={styles.mini}>
                          <ThemedText type="smallBold">{v ?? 0}</ThemedText>
                          <ThemedText
                            type="small"
                            themeColor="textSecondary"
                            style={styles.miniLabel}
                          >
                            {t(`player.m_${k}`)}
                          </ThemedText>
                        </View>
                      ))}
                      <Icon
                        name={isOpen ? "up" : "down"}
                        size={18}
                        color={theme.textSecondary}
                      />
                    </Pressable>
                    {isOpen && (
                      <View style={styles.detail}>
                        {statGroups(l).map((g) => (
                          <View key={g.key}>
                            <ThemedText
                              type="smallBold"
                              style={{ paddingBottom: 2 }}
                            >
                              {t(`player.g_${g.key}`)}
                            </ThemedText>
                            {g.items.map(([k, v]) => (
                              <View key={k} style={styles.fact}>
                                <ThemedText
                                  type="small"
                                  themeColor="textSecondary"
                                >
                                  {t(`player.f_${k}`)}
                                </ThemedText>
                                <ThemedText type="smallBold">{v}</ThemedText>
                              </View>
                            ))}
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                );
              })}
            </>
          )}
        </View>
      ) : null}
    </States>
  );
}

/** Every move, newest first: date, fee or kind, and both clubs. */
export function TransfersView({ id }: { id: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const q = usePlayerTransfers(id, true);
  const rows = withLongListAd(
    (q.data ?? []).map((item) => ({ type: "row" as const, item })),
    (r) => r.type === "row",
  );
  return (
    <States
      query={q}
      empty={q.data && q.data.length === 0 ? t("player.noTransfers") : null}
    >
      <View style={styles.stack}>
        {rows.map((r, i) => {
          if (r.type === "ad") return <ListAd key={r.key} />;
          const m = r.item;
          return (
            <View
              key={`${m.date}-${i}`}
              style={[
                styles.card,
                styles.padded,
                { backgroundColor: theme.backgroundElement },
              ]}
            >
              <View style={styles.between}>
                <ThemedText type="small" themeColor="textSecondary">
                  {dateLabel(m.date)}
                </ThemedText>
                {m.type ? (
                  <ThemedText type="smallBold">{m.type}</ThemedText>
                ) : null}
              </View>
              <View style={styles.move}>
                <ClubChip club={m.from} />
                <Icon name="right" size={16} color={theme.textSecondary} />
                <ClubChip club={m.to} />
              </View>
            </View>
          );
        })}
      </View>
    </States>
  );
}

function ClubChip({ club }: { club: { id: number; name: string } | null }) {
  const { t } = useTranslation();
  if (!club) {
    return (
      <ThemedText type="small" themeColor="textSecondary" style={styles.chip}>
        {t("player.noClub")}
      </ThemedText>
    );
  }
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => openTeam(club.id)}
      style={styles.chip}
    >
      <Crest id={club.id} size={20} />
      <ThemedText type="small" numberOfLines={2} style={{ flexShrink: 1 }}>
        {club.name}
      </ThemedText>
    </Pressable>
  );
}

/** Honours by kind (won, runner-up…), then by competition, with the seasons. */
export function TrophiesView({ id }: { id: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const q = usePlayerTrophies(id, true);
  const groups = groupTrophies(q.data ?? []);
  return (
    <States
      query={q}
      empty={q.data && q.data.length === 0 ? t("player.noTrophies") : null}
    >
      <View style={styles.stack}>
        {groups.map((g) => (
          <View key={g.place} style={{ gap: Spacing.two }}>
            <View style={styles.inline}>
              {g.won ? <Icon name="trophy" size={18} color={ACCENT} /> : null}
              <ThemedText type="smallBold">{g.place}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {g.count}
              </ThemedText>
            </View>
            {g.competitions.map((c) => (
              <View
                key={`${c.league}|${c.country}`}
                style={[
                  styles.card,
                  styles.padded,
                  { backgroundColor: theme.backgroundElement },
                ]}
              >
                <ThemedText type="smallBold">
                  {c.league}
                  {c.seasons.length > 1 ? ` × ${c.seasons.length}` : ""}
                  {c.country && c.country !== "World" ? ` · ${c.country}` : ""}
                </ThemedText>
                {c.seasons.length > 0 ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {c.seasons.join(", ")}
                  </ThemedText>
                ) : null}
              </View>
            ))}
          </View>
        ))}
      </View>
    </States>
  );
}

/** Past absences, newest first, with how long each lasted. */
export function AbsencesView({ id }: { id: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const q = usePlayerAbsences(id, true);
  const rows = withLongListAd(
    (q.data ?? []).map((item) => ({ type: "row" as const, item })),
    (r) => r.type === "row",
  );
  return (
    <States
      query={q}
      empty={q.data && q.data.length === 0 ? t("player.noInjuries") : null}
    >
      <View style={styles.stack}>
        {rows.map((r, i) => {
          if (r.type === "ad") return <ListAd key={r.key} />;
          const a = r.item;
          const days = absenceDays(a);
          return (
            <View
              key={`${a.start}-${i}`}
              style={[
                styles.card,
                styles.padded,
                { backgroundColor: theme.backgroundElement },
              ]}
            >
              <View style={styles.between}>
                <ThemedText type="smallBold">{a.type}</ThemedText>
                {days ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {duration(days)}
                  </ThemedText>
                ) : null}
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                {[
                  dateLabel(a.start),
                  a.end ? dateLabel(a.end) : t("player.ongoing"),
                ]
                  .filter(Boolean)
                  .join(" – ")}
              </ThemedText>
            </View>
          );
        })}
      </View>
    </States>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Spacing.two },
  totals: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.two },
  total: {
    flexGrow: 1,
    flexBasis: "45%",
    borderRadius: 12,
    padding: Spacing.three,
  },
  card: { borderRadius: 12, overflow: "hidden" },
  padded: { padding: Spacing.three, gap: Spacing.one },
  line: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    padding: Spacing.three,
  },
  inline: { flexDirection: "row", alignItems: "center", gap: Spacing.one },
  mini: { alignItems: "center", minWidth: 30 },
  miniLabel: { fontSize: 10 },
  detail: { padding: Spacing.three, gap: Spacing.three },
  fact: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: Spacing.three,
  },
  between: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.two,
  },
  move: { flexDirection: "row", alignItems: "center", gap: Spacing.two },
  chip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.one,
    minHeight: 36,
  },
});
