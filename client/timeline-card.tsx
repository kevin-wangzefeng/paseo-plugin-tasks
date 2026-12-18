import {
  useRpc,
  useSettings,
  type PluginSurfaceProps,
  type PluginTimelineItemProps,
} from "@getpaseo/plugin/client";
import { Icon, useRevealedText, useToast } from "@getpaseo/plugin/client/react-native";
import * as PaseoUi from "@getpaseo/plugin/client/ui";
import {
  SettingsAction,
  SettingsCard,
  SettingsSection,
  SettingsSelect,
  SettingsSwitch,
} from "@getpaseo/plugin/client/ui";
import { useQuery } from "@tanstack/react-query";
import React from "react";
import { Pressable, Text, View } from "react-native";
import {
  getTaskByKeyRpc,
  seedDemoRpc,
  type TaskCardData,
  type TaskTextData,
} from "../shared/contract";
import { tasksSettings } from "../shared/settings";
import { PriorityBadge, StatusBadge, StatusIcon } from "./badges";
import { useT } from "./i18n";

const Markdown =
  "Markdown" in PaseoUi
    ? (PaseoUi.Markdown as React.ComponentType<{ children: string }>)
    : undefined;

export function TaskTimelineTextItem({
  item,
  theme,
}: PluginTimelineItemProps<TaskTextData>) {
  const revealed = useRevealedText(item.data.text, item.data.phase);
  return (
    <View style={{ paddingVertical: 4 }}>
      {Markdown ? (
        <Markdown>{revealed}</Markdown>
      ) : (
        <Text
          selectable
          style={{
            color: theme.colors.foreground,
            fontSize: 14,
            lineHeight: 20,
          }}
        >
          {revealed}
        </Text>
      )}
    </View>
  );
}

export function TaskTimelineCardItem({
  item,
  theme,
  onOpenTask,
}: PluginTimelineItemProps<TaskCardData> & {
  onOpenTask: (taskKey: string) => void;
}) {
  const { t } = useT();
  const getTaskByKey = useRpc(getTaskByKeyRpc);
  const { taskKey, fallbackTitle, valid } = item.data;

  const taskQuery = useQuery({
    queryKey: ["tasks", "byKey", taskKey],
    queryFn: () => getTaskByKey({ taskKey }),
    enabled: valid && taskKey.length > 0,
    refetchInterval: 4000,
  });

  if (!valid) {
    return (
      <View
        style={{
          marginVertical: 6,
          padding: 12,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: theme.colors.statusDanger,
          backgroundColor: theme.colors.surface1,
        }}
      >
        <Text style={{ color: theme.colors.statusDanger, fontSize: 13 }}>
          {t("timeline.invalidTaskLink")}
        </Text>
      </View>
    );
  }

  const task = taskQuery.data?.task;

  if (taskQuery.isLoading) {
    return (
      <View
        style={{
          marginVertical: 6,
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: theme.colors.border,
          backgroundColor: theme.colors.surface1,
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
        }}
      >
        <StatusIcon status="backlog" theme={theme} />
        <Text
          style={{
            color: theme.colors.foregroundMuted,
            fontSize: 12,
            fontWeight: "700",
          }}
        >
          {taskKey}
        </Text>
        <Text
          numberOfLines={1}
          style={{
            color: theme.colors.foregroundMuted,
            fontSize: 13,
            flex: 1,
          }}
        >
          {fallbackTitle ?? t("timeline.loadingTask")}
        </Text>
      </View>
    );
  }

  if (!task) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => onOpenTask(taskKey)}
        style={{
          marginVertical: 6,
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderRadius: 8,
          borderWidth: 1,
          borderStyle: "dashed",
          borderColor: theme.colors.border,
          backgroundColor: theme.colors.surface1,
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
        }}
      >
        <StatusIcon status="backlog" theme={theme} />
        <Text
          style={{
            color: theme.colors.foregroundMuted,
            fontSize: 12,
            fontWeight: "700",
          }}
        >
          {taskKey}
        </Text>
        <Text
          numberOfLines={1}
          style={{
            color: theme.colors.foregroundMuted,
            fontSize: 13,
            flex: 1,
          }}
        >
          {fallbackTitle
            ? t("timeline.notFoundWithTitle", { title: fallbackTitle })
            : t("timeline.taskNotFoundDeleted")}
        </Text>
        <Icon name="ArrowUpRight" size={14} color={theme.colors.foregroundMuted} />
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${task.key} ${task.title}`}
      onPress={() => onOpenTask(task.key)}
      style={{
        marginVertical: 6,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.surface1,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
      }}
    >
      <StatusIcon status={task.status} theme={theme} size={15} />
      <Text
        style={{
          color: theme.colors.foregroundMuted,
          fontSize: 12,
          fontWeight: "700",
        }}
      >
        {task.key}
      </Text>
      <Text
        numberOfLines={1}
        style={{
          color: theme.colors.foreground,
          fontSize: 13,
          fontWeight: "600",
          flex: 1,
        }}
      >
        {task.title}
      </Text>
      <StatusBadge status={task.status} theme={theme} />
      {task.priority !== "none" ? (
        <PriorityBadge priority={task.priority} theme={theme} />
      ) : null}
      <Icon name="ArrowUpRight" size={14} color={theme.colors.foregroundMuted} />
    </Pressable>
  );
}

export function TasksSettingsScreen({ theme }: PluginSurfaceProps) {
  const { t } = useT();
  const settings = useSettings(tasksSettings);
  const seedDemo = useRpc(seedDemoRpc);
  const toast = useToast();

  if (settings.status === "loading") {
    return (
      <View style={{ padding: 16 }}>
        <Text style={{ color: theme.colors.foregroundMuted }}>
          {t("settings.loading")}
        </Text>
      </View>
    );
  }

  if (settings.status !== "ready") {
    return (
      <View style={{ padding: 16, gap: 12 }}>
        <Text style={{ color: theme.colors.statusDanger }}>
          {t("settings.loadError", { error: settings.error })}
        </Text>
        <SettingsAction
          label={t("settings.resetSettings")}
          actionLabel={t("settings.reset")}
          onPress={() => void settings.reset()}
        />
      </View>
    );
  }

  const { values, revision } = settings;

  return (
    <View style={{ gap: 20 }}>
      <SettingsSection title={t("settings.sectionAgentIntegration")}>
        <SettingsCard>
          <SettingsSwitch
            label={t("settings.injectCliLabel")}
            hint={t("settings.injectCliHint")}
            value={values.autoInjectCliAndMcp}
            onValueChange={(next) =>
              void settings.save(
                { ...values, autoInjectCliAndMcp: next },
                revision,
              )
            }
          />
          <SettingsSwitch
            label={t("settings.injectInstructionsLabel")}
            hint={t("settings.injectInstructionsHint")}
            value={values.autoInjectInstructions}
            onValueChange={(next) =>
              void settings.save(
                { ...values, autoInjectInstructions: next },
                revision,
              )
            }
          />
          <SettingsSwitch
            label={t("settings.reportSilentLabel")}
            value={values.reportSilentSubtaskAgents}
            onValueChange={(next) =>
              void settings.save(
                { ...values, reportSilentSubtaskAgents: next },
                revision,
              )
            }
          />
          <SettingsSwitch
            label={t("settings.requireEvidenceLabel")}
            value={values.requireReviewEvidence}
            onValueChange={(next) =>
              void settings.save(
                { ...values, requireReviewEvidence: next },
                revision,
              )
            }
          />
          <SettingsSwitch
            label="Let agents permanently delete tasks"
            value={values.allowTaskDelete}
            onValueChange={(next) =>
              void settings.save(
                { ...values, allowTaskDelete: next },
                revision,
              )
            }
          />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title={t("settings.sectionBoardDefaults")}>
        <SettingsCard>
          <SettingsSelect
            label={t("settings.defaultViewLabel")}
            value={values.defaultView}
            options={[
              { label: t("settings.viewBoardOption"), value: "board" },
              { label: t("settings.viewListOption"), value: "list" },
            ]}
            onValueChange={(next) =>
              void settings.save(
                {
                  ...values,
                  defaultView: next === "list" ? "list" : "board",
                },
                revision,
              )
            }
          />
          <SettingsSwitch
            label={t("settings.showCompletedLabel")}
            value={values.showCompletedInBoard}
            onValueChange={(next) =>
              void settings.save(
                { ...values, showCompletedInBoard: next },
                revision,
              )
            }
          />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title={t("settings.sectionEvaluationData")}>
        <SettingsCard>
          <SettingsAction
            label={t("settings.seedLabel")}
            hint={t("settings.seedHint")}
            actionLabel={t("settings.seedAction")}
            onPress={async () => {
              try {
                const res = await seedDemo({});
                toast.show(
                  t("settings.seededToast", {
                    projects: res.projectsCreated,
                    tasks: res.tasksCreated,
                  }),
                  { variant: "success" },
                );
              } catch (error) {
                toast.error(
                  error instanceof Error ? error.message : String(error),
                );
              }
            }}
          />
        </SettingsCard>
      </SettingsSection>
    </View>
  );
}
