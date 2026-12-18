import type { PluginTheme } from "@getpaseo/plugin";
import { Icon } from "@getpaseo/plugin/client/react-native";
import React from "react";
import { Text, View } from "react-native";
import {
  resolveColorHex,
  type TaskPriority,
  type TaskStatus,
  type TaskThreadLiveStatus,
} from "../shared/constants";
import type { PlaybookStage, Task } from "../shared/contract";
import { agentExcerpt } from "./board-logic";
import {
  priorityLabel,
  statusLabel,
  threadStatusLabel,
  tStatic,
  useT,
  type Translator,
} from "./i18n";

export function statusIconName(status: TaskStatus): string {
  switch (status) {
    case "backlog":
      return "CircleDashed";
    case "todo":
      return "Circle";
    case "in_progress":
      return "Clock";
    case "on_hold":
      return "PauseCircle";
    case "in_review":
      return "Eye";
    case "done":
      return "CheckCircle2";
    case "canceled":
      return "XCircle";
  }
}

export function statusColor(status: TaskStatus, theme: PluginTheme): string {
  switch (status) {
    case "backlog":
      return theme.colors.foregroundMuted;
    case "todo":
      return theme.colors.foreground;
    case "in_progress":
      return "#f59e0b";
    case "on_hold":
      return theme.colors.foregroundMuted;
    case "in_review":
      return "#3b82f6";
    case "done":
      return theme.colors.statusSuccess;
    case "canceled":
      return theme.colors.foregroundMuted;
  }
}

export function priorityIconName(priority: TaskPriority): string {
  switch (priority) {
    case "urgent":
      return "AlertTriangle";
    case "high":
      return "ArrowUp";
    case "medium":
      return "Equal";
    case "low":
      return "ArrowDown";
    case "none":
      return "Minus";
  }
}

export function priorityColor(priority: TaskPriority, theme: PluginTheme): string {
  switch (priority) {
    case "urgent":
      return theme.colors.statusDanger;
    case "high":
      return "#f97316";
    case "medium":
      return "#eab308";
    case "low":
      return "#3b82f6";
    case "none":
      return theme.colors.foregroundMuted;
  }
}

export function StatusIcon({
  status,
  theme,
  size = 14,
}: {
  status: TaskStatus;
  theme: PluginTheme;
  size?: number;
}) {
  return (
    <Icon
      name={statusIconName(status)}
      size={size}
      color={statusColor(status, theme)}
    />
  );
}

export function PriorityIcon({
  priority,
  theme,
  size = 14,
}: {
  priority: TaskPriority;
  theme: PluginTheme;
  size?: number;
}) {
  return (
    <Icon
      name={priorityIconName(priority)}
      size={size}
      color={priorityColor(priority, theme)}
    />
  );
}

export function StatusBadge({
  status,
  theme,
}: {
  status: TaskStatus;
  theme: PluginTheme;
}) {
  const { t } = useT();
  const color = statusColor(status, theme);
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        backgroundColor: theme.colors.surface2,
        borderWidth: 1,
        borderColor: theme.colors.border,
      }}
    >
      <Icon name={statusIconName(status)} size={12} color={color} />
      <Text
        style={{
          color: theme.colors.foreground,
          fontSize: 11,
          fontWeight: "600",
        }}
      >
        {statusLabel(t, status)}
      </Text>
    </View>
  );
}

export function PriorityBadge({
  priority,
  theme,
}: {
  priority: TaskPriority;
  theme: PluginTheme;
}) {
  const { t } = useT();
  const color = priorityColor(priority, theme);
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 6,
        backgroundColor: theme.colors.surface2,
      }}
    >
      <Icon name={priorityIconName(priority)} size={12} color={color} />
      <Text
        style={{
          color:
            priority === "none"
              ? theme.colors.foregroundMuted
              : theme.colors.foreground,
          fontSize: 11,
          fontWeight: "500",
        }}
      >
        {priorityLabel(t, priority)}
      </Text>
    </View>
  );
}

export function ThreadLiveStatusBadge({
  status,
  theme,
}: {
  status: TaskThreadLiveStatus;
  theme: PluginTheme;
}) {
  const { t } = useT();
  const color =
    status === "working" || status === "starting"
      ? "#f59e0b"
      : status === "failed"
        ? theme.colors.statusDanger
        : status === "completed"
          ? theme.colors.statusSuccess
          : theme.colors.foregroundMuted;
  const label = threadStatusLabel(t, status);
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 999,
        backgroundColor: theme.colors.surface2,
      }}
    >
      <View
        style={{
          width: 6,
          height: 6,
          borderRadius: 3,
          backgroundColor: color,
        }}
      />
      <Text
        style={{
          color: theme.colors.foreground,
          fontSize: 11,
          fontWeight: "600",
        }}
      >
        {label}
      </Text>
    </View>
  );
}

export function LabelPill({
  name,
  color,
  theme,
}: {
  name: string;
  color: string;
  theme: PluginTheme;
}) {
  const hex = resolveColorHex(color);
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 999,
        backgroundColor: theme.colors.surface2,
        borderWidth: 1,
        borderColor: theme.colors.border,
      }}
    >
      <View
        style={{
          width: 6,
          height: 6,
          borderRadius: 3,
          backgroundColor: hex,
        }}
      />
      <Text
        style={{
          color: theme.colors.foreground,
          fontSize: 11,
          fontWeight: "500",
        }}
      >
        {name}
      </Text>
    </View>
  );
}

export function ProjectDot({
  color,
  size = 8,
}: {
  color: string;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: resolveColorHex(color),
      }}
    />
  );
}

export function formatRelativeTime(iso: string, t: Translator = tStatic): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return t("time.justNow");
  if (diffSec < 3600)
    return t("time.minutesAgo", { count: Math.floor(diffSec / 60) });
  if (diffSec < 86400)
    return t("time.hoursAgo", { count: Math.floor(diffSec / 3600) });
  if (diffSec < 86400 * 7)
    return t("time.daysAgo", { count: Math.floor(diffSec / 86400) });
  return iso.slice(0, 10);
}

// One line under a card: the agents' state, what they last said, and when.
export function AgentLine({ task, theme }: { task: Task; theme: PluginTheme }) {
  const { t } = useT();
  if (!task.agentStatus) return null;
  const color =
    task.agentStatus === "waiting"
      ? theme.colors.statusWarning
      : task.agentStatus === "failed"
        ? theme.colors.statusDanger
        : task.agentStatus === "working"
          ? "#f59e0b"
          : task.agentStatus === "completed"
            ? theme.colors.statusSuccess
            : theme.colors.foregroundMuted;
  const statusText = threadStatusLabel(t, task.agentStatus);
  const text =
    task.agentStatus === "waiting" || task.agentStatus === "failed"
      ? statusText
      : agentExcerpt(task.agentNote) ?? statusText;
  return (
    <View
      accessibilityLabel={`Agent ${statusText}`}
      style={{ flexDirection: "row", alignItems: "center", gap: 6, minWidth: 0 }}
    >
      <View
        style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color }}
      />
      <Text
        numberOfLines={1}
        style={{
          flexShrink: 1,
          color: theme.colors.foregroundMuted,
          fontSize: 11,
        }}
      >
        {text}
      </Text>
      {task.agentAt ? (
        <Text
          numberOfLines={1}
          style={{
            flexShrink: 0,
            color: theme.colors.foregroundMuted,
            fontSize: 11,
          }}
        >
          · {formatRelativeTime(task.agentAt, t)}
        </Text>
      ) : null}
    </View>
  );
}

// Where a task's Playbooks run is, read from Playbooks. Hidden without a run.
export function PlaybookStageLine({ stage, theme }: { stage?: PlaybookStage; theme: PluginTheme }) {
  const { t } = useT();
  if (!stage) return null;
  const text = stage.step
    ? stage.waiting
      ? t("playbook.waitingAt", {
          step: stage.step,
          done: stage.done,
          total: stage.total,
        })
      : t("playbook.stepProgress", {
          step: stage.step,
          done: stage.done,
          total: stage.total,
        })
    : stage.status === "completed"
      ? t("playbook.completed", { title: stage.playbookTitle })
      : t("playbook.statusLine", {
          title: stage.playbookTitle,
          status: stage.status,
        });
  return (
    <View
      accessibilityLabel={t("playbook.a11yStage", { text })}
      style={{ flexDirection: "row", alignItems: "center", gap: 6, minWidth: 0 }}
    >
      <Icon name="Workflow" size={11} color={stage.waiting ? theme.colors.statusWarning : theme.colors.foregroundMuted} />
      <Text numberOfLines={1} style={{ color: theme.colors.foregroundMuted, fontSize: 11, flexShrink: 1 }}>
        {text}
      </Text>
    </View>
  );
}
