import { prefixError } from "./prefix";
import type { PluginTheme } from "@getpaseo/plugin";
import { useRpc } from "@getpaseo/plugin/client";
import {
  Icon,
  Modal,
  TextInput,
  useToast,
} from "@getpaseo/plugin/client/react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import {
  PRESET_PERMISSION_MODES,
  PROJECT_COLORS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type PresetEnvironmentKind,
  type PresetPermissionMode,
  type TaskPriority,
  type TaskStatus,
} from "../shared/constants";
import {
  createFolderRpc,
  createLabelRpc,
  createPresetRpc,
  createProjectRpc,
  createTaskRpc,
  deleteFolderRpc,
  deleteLabelRpc,
  deletePresetRpc,
  deleteProjectRpc,
  listFoldersRpc,
  listLabelsRpc,
  listPaseoProjectsRpc,
  listPresetsRpc,
  listProjectsRpc,
  listProviderCatalogRpc,
  renameProjectPrefixRpc,
  updateProjectRpc,
  type Project,
} from "../shared/contract";
import { LabelPill, ProjectDot } from "./badges";
import {
  checkInLabel,
  colorLabel,
  permissionModeLabel,
  priorityLabel,
  reasoningLabel,
  statusLabel,
  useT,
} from "./i18n";

const CHECK_IN_CRONS = [
  null,
  "0 * * * *",
  "0 9 * * 1-5",
  "0 9 * * *",
] as const;

export function NewTaskModal({
  open,
  onOpenChange,
  defaultProjectId,
  defaultStatus = "todo",
  theme,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultProjectId: string | null;
  defaultStatus?: TaskStatus;
  theme: PluginTheme;
  onCreated?: (taskKey: string) => void;
}) {
  const { t } = useT();
  const queryClient = useQueryClient();
  const toast = useToast();
  const listProjects = useRpc(listProjectsRpc);
  const listLabels = useRpc(listLabelsRpc);
  const createTask = useRpc(createTaskRpc);

  const projectsQuery = useQuery({
    queryKey: ["tasks", "projects"],
    queryFn: () => listProjects({}),
    enabled: open,
  });
  const projects = projectsQuery.data?.projects ?? [];

  const [projectId, setProjectId] = useState<string | null>(defaultProjectId);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState("");
  const [selectedLabelIds, setSelectedLabelIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (defaultProjectId) {
      setProjectId(defaultProjectId);
    } else if (!projectId && projects.length > 0) {
      setProjectId(projects[0]!.id);
    }
  }, [defaultProjectId, projects, projectId]);

  useEffect(() => {
    setStatus(defaultStatus);
  }, [defaultStatus]);

  const labelsQuery = useQuery({
    queryKey: ["tasks", "labels", projectId],
    queryFn: () => listLabels({ projectId: projectId! }),
    enabled: open && Boolean(projectId),
  });
  const labels = labelsQuery.data?.labels ?? [];

  async function handleCreate() {
    if (!projectId) {
      toast.error(t("modals.createProjectFirst"));
      return;
    }
    if (!title.trim()) {
      toast.error(t("modals.taskTitleRequired"));
      return;
    }
    setSubmitting(true);
    try {
      const res = await createTask({
        projectId,
        title: title.trim(),
        description,
        status,
        priority,
        dueDate: dueDate.trim() ? dueDate.trim() : null,
        labelIds: selectedLabelIds,
      });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      setTitle("");
      setDescription("");
      setDueDate("");
      setSelectedLabelIds([]);
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      toast.show(t("adopt.createdKey", { key: res.task.key }), {
        variant: "success",
      });
      onOpenChange(false);
      onCreated?.(res.task.key);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      title={t("modals.newTaskTitle")}
      icon={<Icon name="Plus" size={18} color={theme.colors.foreground} />}
      open={open}
      onOpenChange={onOpenChange}
    >
      <Modal.Content>
        <View style={{ gap: 14 }}>
          <View style={{ gap: 6 }}>
            <Text
              style={{
                color: theme.colors.foregroundMuted,
                fontSize: 11,
                fontWeight: "600",
              }}
            >
              {t("modals.fieldProject")}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {projects.map((p) => {
                const active = p.id === projectId;
                return (
                  <Pressable
                    key={p.id}
                    accessibilityRole="button"
                    onPress={() => {
                      setProjectId(p.id);
                      setSelectedLabelIds([]);
                    }}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 8,
                      backgroundColor: active
                        ? theme.colors.accent
                        : theme.colors.surface2,
                    }}
                  >
                    <ProjectDot color={p.color} size={8} />
                    <Text
                      style={{
                        color: active
                          ? theme.colors.accentForeground
                          : theme.colors.foreground,
                        fontSize: 12,
                        fontWeight: active ? "700" : "500",
                      }}
                    >
                      {p.prefix} · {p.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{ gap: 6 }}>
            <Text
              style={{
                color: theme.colors.foregroundMuted,
                fontSize: 11,
                fontWeight: "600",
              }}
            >
              {t("modals.fieldTitle")}
            </Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={t("modals.whatNeedsToBeDone")}
              placeholderTextColor={theme.colors.foregroundMuted}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 9,
                borderRadius: 8,
                backgroundColor: theme.colors.surface2,
                color: theme.colors.foreground,
                fontSize: 14,
              }}
            />
          </View>

          <View style={{ gap: 6 }}>
            <Text
              style={{
                color: theme.colors.foregroundMuted,
                fontSize: 11,
                fontWeight: "600",
              }}
            >
              {t("modals.fieldDescription")}
            </Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              multiline
              placeholder={t("modals.descriptionPlaceholder")}
              placeholderTextColor={theme.colors.foregroundMuted}
              style={{
                minHeight: 84,
                paddingHorizontal: 12,
                paddingVertical: 9,
                borderRadius: 8,
                backgroundColor: theme.colors.surface2,
                color: theme.colors.foreground,
                fontSize: 13,
                textAlignVertical: "top",
              }}
            />
          </View>

          <View style={{ gap: 6 }}>
            <Text
              style={{
                color: theme.colors.foregroundMuted,
                fontSize: 11,
                fontWeight: "600",
              }}
            >
              {t("modals.fieldStatus")}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {TASK_STATUSES.map((s) => {
                const active = status === s;
                return (
                  <Pressable
                    key={s}
                    accessibilityRole="button"
                    onPress={() => setStatus(s)}
                    style={{
                      paddingHorizontal: 9,
                      paddingVertical: 5,
                      borderRadius: 999,
                      backgroundColor: active
                        ? theme.colors.accent
                        : theme.colors.surface2,
                    }}
                  >
                    <Text
                      style={{
                        color: active
                          ? theme.colors.accentForeground
                          : theme.colors.foreground,
                        fontSize: 11,
                        fontWeight: active ? "700" : "500",
                      }}
                    >
                      {statusLabel(t, s)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{ gap: 6 }}>
            <Text
              style={{
                color: theme.colors.foregroundMuted,
                fontSize: 11,
                fontWeight: "600",
              }}
            >
              {t("modals.fieldPriority")}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {TASK_PRIORITIES.map((p) => {
                const active = priority === p;
                return (
                  <Pressable
                    key={p}
                    accessibilityRole="button"
                    onPress={() => setPriority(p)}
                    style={{
                      paddingHorizontal: 9,
                      paddingVertical: 5,
                      borderRadius: 7,
                      backgroundColor: active
                        ? theme.colors.accent
                        : theme.colors.surface2,
                    }}
                  >
                    <Text
                      style={{
                        color: active
                          ? theme.colors.accentForeground
                          : theme.colors.foreground,
                        fontSize: 11,
                        fontWeight: active ? "700" : "500",
                      }}
                    >
                      {priorityLabel(t, p)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {labels.length > 0 ? (
            <View style={{ gap: 6 }}>
              <Text
                style={{
                  color: theme.colors.foregroundMuted,
                  fontSize: 11,
                  fontWeight: "600",
                }}
              >
                {t("modals.fieldLabels")}
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {labels.map((l) => {
                  const selected = selectedLabelIds.includes(l.id);
                  return (
                    <Pressable
                      key={l.id}
                      accessibilityRole="button"
                      onPress={() =>
                        setSelectedLabelIds((prev) =>
                          prev.includes(l.id)
                            ? prev.filter((id) => id !== l.id)
                            : [...prev, l.id],
                        )
                      }
                      style={{ opacity: selected ? 1 : 0.45 }}
                    >
                      <LabelPill name={l.name} color={l.color} theme={theme} />
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          <View style={{ gap: 6 }}>
            <Text
              style={{
                color: theme.colors.foregroundMuted,
                fontSize: 11,
                fontWeight: "600",
              }}
            >
              {t("modals.fieldDueDateOptional")}
            </Text>
            <TextInput
              value={dueDate}
              onChangeText={setDueDate}
              placeholder="2026-10-31"
              placeholderTextColor={theme.colors.foregroundMuted}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 8,
                backgroundColor: theme.colors.surface2,
                color: theme.colors.foreground,
                fontSize: 13,
              }}
            />
          </View>

          <Pressable
            accessibilityRole="button"
            disabled={submitting}
            onPress={() => void handleCreate()}
            style={{
              paddingVertical: 11,
              borderRadius: 8,
              backgroundColor: theme.colors.accent,
              alignItems: "center",
              opacity: submitting ? 0.6 : 1,
            }}
          >
            <Text
              style={{
                color: theme.colors.accentForeground,
                fontSize: 14,
                fontWeight: "700",
              }}
            >
              {submitting ? t("modals.creating") : t("modals.createTask")}
            </Text>
          </Pressable>
        </View>
      </Modal.Content>
    </Modal>
  );
}

export function ManageModal({
  open,
  onOpenChange,
  initialTab = "projects",
  theme,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTab?: "projects" | "presets";
  theme: PluginTheme;
}) {
  const { t } = useT();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [tab, setTab] = useState<"projects" | "presets">(initialTab);
  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  const listProjects = useRpc(listProjectsRpc);
  const createProject = useRpc(createProjectRpc);
  const updateProject = useRpc(updateProjectRpc);
  const renamePrefix = useRpc(renameProjectPrefixRpc);
  const deleteProject = useRpc(deleteProjectRpc);
  const listFolders = useRpc(listFoldersRpc);
  const createFolder = useRpc(createFolderRpc);
  const deleteFolder = useRpc(deleteFolderRpc);
  const listLabels = useRpc(listLabelsRpc);
  const createLabel = useRpc(createLabelRpc);
  const deleteLabel = useRpc(deleteLabelRpc);
  const listPaseoProjects = useRpc(listPaseoProjectsRpc);
  const listPresets = useRpc(listPresetsRpc);
  const createPreset = useRpc(createPresetRpc);
  const deletePreset = useRpc(deletePresetRpc);
  const listProviderCatalog = useRpc(listProviderCatalogRpc);

  const projectsQuery = useQuery({
    queryKey: ["tasks", "projects"],
    queryFn: () => listProjects({}),
    enabled: open,
  });
  const foldersQuery = useQuery({
    queryKey: ["tasks", "folders"],
    queryFn: () => listFolders({}),
    enabled: open,
  });
  const paseoProjectsQuery = useQuery({
    queryKey: ["tasks", "paseoProjects"],
    queryFn: () => listPaseoProjects({}),
    enabled: open,
  });
  const presetsQuery = useQuery({
    queryKey: ["tasks", "presets"],
    queryFn: () => listPresets({}),
    enabled: open,
  });
  const providerCatalogQuery = useQuery({
    queryKey: ["tasks", "providerCatalog"],
    queryFn: () => listProviderCatalog({}),
    enabled: open && tab === "presets",
  });

  const projects = projectsQuery.data?.projects ?? [];
  const folders = foldersQuery.data?.folders ?? [];
  const paseoProjects = paseoProjectsQuery.data?.bbProjects ?? [];
  const presets = presetsQuery.data?.presets ?? [];
  const providerCatalog = providerCatalogQuery.data?.providers ?? [];

  // Project creation form state
  const [projName, setProjName] = useState("");
  const [projPrefix, setProjPrefix] = useState("");
  const [projColor, setProjColor] = useState<string>("blue");
  const [projFolderId, setProjFolderId] = useState<string | null>(null);
  const [projLinkedId, setProjLinkedId] = useState<string | null>(null);
  const [projStages, setProjStages] = useState("");
  const [prefixDrafts, setPrefixDrafts] = useState<Record<string, string>>({});
  const [stageDrafts, setStageDrafts] = useState<Record<string, string>>({});
  const [newFolderName, setNewFolderName] = useState("");

  // Selected project for label management
  const [selectedProjForLabels, setSelectedProjForLabels] = useState<
    string | null
  >(null);
  useEffect(() => {
    if (!selectedProjForLabels && projects.length > 0) {
      setSelectedProjForLabels(projects[0]!.id);
    }
  }, [projects, selectedProjForLabels]);

  const labelsQuery = useQuery({
    queryKey: ["tasks", "labels", selectedProjForLabels],
    queryFn: () => listLabels({ projectId: selectedProjForLabels! }),
    enabled: open && Boolean(selectedProjForLabels),
  });
  const projectLabels = labelsQuery.data?.labels ?? [];
  const [newLabelName, setNewLabelName] = useState("");
  const [newLabelColor, setNewLabelColor] = useState<string>("blue");

  // Preset creation form state
  const [presetName, setPresetName] = useState("");
  const [presetProvider, setPresetProvider] = useState("codex");
  const [presetModel, setPresetModel] = useState("gpt-5.4");
  const [presetReasoning, setPresetReasoning] = useState("high");
  const [presetPermission, setPresetPermission] =
    useState<PresetPermissionMode>("auto");
  const [presetEnvironment, setPresetEnvironment] =
    useState<PresetEnvironmentKind>("new-worktree");
  const [presetBaseBranch, setPresetBaseBranch] = useState("");
  const [presetCheckIn, setPresetCheckIn] = useState<string | null>(null);
  const [presetInstructions, setPresetInstructions] = useState("");

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ["tasks"] });
  };

  async function handleCreateProject() {
    if (!projName.trim()) {
      toast.error(t("modals.projectNameRequired"));
      return;
    }
    const derivedPrefix =
      projPrefix.trim().toUpperCase() ||
      projName
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 6) ||
      "PROJ";
    try {
      const res = await createProject({
        name: projName.trim(),
        prefix: derivedPrefix,
        color: projColor,
        folderId: projFolderId,
        linkedBbProjectId: projLinkedId,
        stages: projStages.split(/[,\n]/),
      });
      setProjName("");
      setProjPrefix("");
      setProjStages("");
      invalidateAll();
      toast.show(t("modals.createdProject", { prefix: res.project.prefix }), {
        variant: "success",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
  }

  async function handleLinkProject(
    project: Project,
    nextPaseoProjectId: string | null,
  ) {
    try {
      await updateProject({
        projectId: project.id,
        linkedBbProjectId: nextPaseoProjectId,
      });
      invalidateAll();
      toast.show(t("modals.updatedLink", { prefix: project.prefix }), {
        variant: "success",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
  }

  async function handleAutoStart(project: Project, presetId: string | null) {
    if (project.autoStartPresetId === presetId) return;
    try {
      await updateProject({ projectId: project.id, autoStartPresetId: presetId });
      invalidateAll();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
  }

  async function handleSavePrefix(project: Project) {
    const draft = (prefixDrafts[project.id] ?? project.prefix).trim();
    if (draft === project.prefix || prefixError(draft, project.id, projects)) {
      return;
    }
    try {
      const res = await renamePrefix({ projectId: project.id, prefix: draft });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      setPrefixDrafts(({ [project.id]: _, ...rest }) => rest);
      invalidateAll();
      toast.show(
        t("modals.prefixRenamed", {
          from: project.prefix,
          to: res.project.prefix,
        }),
        {
          variant: "success",
        },
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
  }

  async function handleSaveStages(project: Project) {
    const draft = stageDrafts[project.id];
    if (draft === undefined) return;
    const stages = draft
      .split(/[,\n]/)
      .map((stage) => stage.trim())
      .filter(Boolean);
    try {
      if (stages.join("\n") !== project.stages.join("\n")) {
        await updateProject({ projectId: project.id, stages });
        invalidateAll();
        toast.show(t("modals.updatedStages", { prefix: project.prefix }), {
          variant: "success",
        });
      }
      setStageDrafts(({ [project.id]: _, ...rest }) => rest);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
  }

  async function handleCreatePreset() {
    if (!presetName.trim() || !presetProvider.trim() || !presetModel.trim()) {
      toast.error(t("modals.presetRequiredFields"));
      return;
    }
    try {
      const res = await createPreset({
        name: presetName.trim(),
        providerId: presetProvider.trim(),
        modelId: presetModel.trim(),
        reasoningLevel: presetReasoning.trim() || "high",
        serviceTier: null,
        permissionMode: presetPermission,
        environmentKind: presetEnvironment,
        baseBranch:
          presetEnvironment === "new-worktree" && presetBaseBranch.trim()
            ? presetBaseBranch.trim()
            : null,
        machineId: null,
        checkIn: presetCheckIn,
        instructions: presetInstructions,
      });
      setPresetName("");
      setPresetInstructions("");
      invalidateAll();
      toast.show(t("modals.createdPreset", { name: res.preset.name }), {
        variant: "success",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
  }

  return (
    <Modal
      title={t("modals.manageTitle")}
      icon={<Icon name="Settings" size={18} color={theme.colors.foreground} />}
      open={open}
      onOpenChange={onOpenChange}
    >
      <Modal.Content>
        <View style={{ gap: 16 }}>
          {/* Tab Switcher */}
          <View
            style={{
              flexDirection: "row",
              gap: 8,
              padding: 4,
              borderRadius: 10,
              backgroundColor: theme.colors.surface2,
            }}
          >
            <Pressable
              accessibilityRole="button"
              onPress={() => setTab("projects")}
              style={{
                flex: 1,
                paddingVertical: 7,
                borderRadius: 7,
                backgroundColor:
                  tab === "projects" ? theme.colors.surface0 : "transparent",
                alignItems: "center",
              }}
            >
              <Text
                style={{
                  color: theme.colors.foreground,
                  fontSize: 13,
                  fontWeight: tab === "projects" ? "700" : "500",
                }}
              >
                {t("modals.tabProjects")}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setTab("presets")}
              style={{
                flex: 1,
                paddingVertical: 7,
                borderRadius: 7,
                backgroundColor:
                  tab === "presets" ? theme.colors.surface0 : "transparent",
                alignItems: "center",
              }}
            >
              <Text
                style={{
                  color: theme.colors.foreground,
                  fontSize: 13,
                  fontWeight: tab === "presets" ? "700" : "500",
                }}
              >
                {t("modals.tabPresets", { count: presets.length })}
              </Text>
            </Pressable>
          </View>

          {tab === "projects" ? (
            <View style={{ gap: 16 }}>
              {/* Existing Projects & Paseo Links */}
              <View style={{ gap: 8 }}>
                <Text
                  style={{
                    color: theme.colors.foregroundMuted,
                    fontSize: 11,
                    fontWeight: "600",
                  }}
                >
                  {t("modals.trackerProjectsHeading", {
                    count: projects.length,
                  })}
                </Text>
                {projects.map((p) => (
                  <View
                    key={p.id}
                    style={{
                      padding: 10,
                      borderRadius: 8,
                      backgroundColor: theme.colors.surface2,
                      gap: 8,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <ProjectDot color={p.color} size={10} />
                        <Text
                          style={{
                            color: theme.colors.foreground,
                            fontSize: 13,
                            fontWeight: "700",
                          }}
                        >
                          {p.prefix} · {p.name}
                        </Text>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        onPress={async () => {
                          const res = await deleteProject({
                            projectId: p.id,
                            force: true,
                          });
                          if (!res.ok) {
                            toast.error(res.error.message);
                            return;
                          }
                          invalidateAll();
                          toast.show(
                            t("modals.deletedProject", { prefix: p.prefix }),
                            {
                              variant: "info",
                            },
                          );
                        }}
                        style={{
                          paddingHorizontal: 7,
                          paddingVertical: 4,
                          borderRadius: 6,
                          backgroundColor: theme.colors.surface1,
                        }}
                      >
                        <Icon
                          name="Trash2"
                          size={12}
                          color={theme.colors.statusDanger}
                        />
                      </Pressable>
                    </View>

                    {/* Link Paseo Project */}
                    <View style={{ gap: 4 }}>
                      <Text
                        style={{
                          color: theme.colors.foregroundMuted,
                          fontSize: 11,
                        }}
                      >
                        {t("modals.linkedPaseoProjectLabel")}
                      </Text>
                      <View
                        style={{
                          flexDirection: "row",
                          flexWrap: "wrap",
                          gap: 6,
                        }}
                      >
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => void handleLinkProject(p, null)}
                          style={{
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            borderRadius: 6,
                            backgroundColor:
                              p.linkedBbProjectId === null
                                ? theme.colors.accent
                                : theme.colors.surface1,
                          }}
                        >
                          <Text
                            style={{
                              color:
                                p.linkedBbProjectId === null
                                  ? theme.colors.accentForeground
                                  : theme.colors.foregroundMuted,
                              fontSize: 11,
                            }}
                          >
                            {t("common.none")}
                          </Text>
                        </Pressable>
                        {paseoProjects.map((pp) => {
                          const active = p.linkedBbProjectId === pp.id;
                          return (
                            <Pressable
                              key={pp.id}
                              accessibilityRole="button"
                              onPress={() => void handleLinkProject(p, pp.id)}
                              style={{
                                paddingHorizontal: 8,
                                paddingVertical: 4,
                                borderRadius: 6,
                                backgroundColor: active
                                  ? theme.colors.accent
                                  : theme.colors.surface1,
                              }}
                            >
                              <Text
                                style={{
                                  color: active
                                    ? theme.colors.accentForeground
                                    : theme.colors.foreground,
                                  fontSize: 11,
                                  fontWeight: active ? "700" : "400",
                                }}
                              >
                                {pp.name}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>

                    <View style={{ gap: 4 }}>
                      <Text
                        style={{
                          color: theme.colors.foregroundMuted,
                          fontSize: 11,
                        }}
                      >
                        {t("modals.taskPrefixLabel")}
                      </Text>
                      <TextInput
                        value={prefixDrafts[p.id] ?? p.prefix}
                        onChangeText={(text) =>
                          setPrefixDrafts((prev) => ({
                            ...prev,
                            [p.id]: text.toUpperCase(),
                          }))
                        }
                        onBlur={() => void handleSavePrefix(p)}
                        onSubmitEditing={() => void handleSavePrefix(p)}
                        autoCapitalize="characters"
                        maxLength={10}
                        placeholderTextColor={theme.colors.foregroundMuted}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 6,
                          backgroundColor: theme.colors.surface1,
                          color: theme.colors.foreground,
                          fontSize: 12,
                        }}
                      />
                      {(() => {
                        const draft = (prefixDrafts[p.id] ?? p.prefix).trim();
                        if (draft === p.prefix) return null;
                        const error = prefixError(draft, p.id, projects);
                        return (
                          <Text
                            style={{
                              color: error
                                ? theme.colors.statusDanger
                                : theme.colors.foregroundMuted,
                              fontSize: 11,
                            }}
                          >
                            {error ??
                              t("modals.prefixRenameWarning", {
                                prefix: p.prefix,
                              })}
                          </Text>
                        );
                      })()}
                    </View>

                    <View style={{ gap: 4 }}>
                      <Text
                        style={{
                          color: theme.colors.foregroundMuted,
                          fontSize: 11,
                        }}
                      >
                        {t("modals.stagesLabel")}
                      </Text>
                      <TextInput
                        value={stageDrafts[p.id] ?? p.stages.join(", ")}
                        onChangeText={(text) =>
                          setStageDrafts((prev) => ({ ...prev, [p.id]: text }))
                        }
                        onBlur={() => void handleSaveStages(p)}
                        placeholder={t("modals.stagesPlaceholder")}
                        placeholderTextColor={theme.colors.foregroundMuted}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 6,
                          backgroundColor: theme.colors.surface1,
                          color: theme.colors.foreground,
                          fontSize: 12,
                        }}
                      />
                    </View>

                    <View style={{ gap: 4 }}>
                      <Text style={{ color: theme.colors.foregroundMuted, fontSize: 11 }}>
                        {t("modals.autoStartLabel")}
                      </Text>
                      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
                        {[{ id: null as string | null, name: t("common.nobody") }, ...presets].map((preset) => {
                          const active = p.autoStartPresetId === preset.id;
                          return (
                            <Pressable
                              key={preset.id ?? "none"}
                              accessibilityRole="button"
                              accessibilityState={{ selected: active }}
                              onPress={() => void handleAutoStart(p, preset.id)}
                              style={{
                                paddingHorizontal: 8,
                                paddingVertical: 4,
                                borderRadius: 6,
                                backgroundColor: active ? theme.colors.accent : theme.colors.surface1,
                              }}
                            >
                              <Text
                                style={{
                                  color: active ? theme.colors.accentForeground : theme.colors.foregroundMuted,
                                  fontSize: 11,
                                  fontWeight: active ? "700" : "400",
                                }}
                              >
                                {preset.name}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  </View>
                ))}
              </View>

              {/* Create Project */}
              <View
                style={{
                  padding: 12,
                  borderRadius: 10,
                  backgroundColor: theme.colors.surface1,
                  borderWidth: 1,
                  borderColor: theme.colors.border,
                  gap: 10,
                }}
              >
                <Text
                  style={{
                    color: theme.colors.foreground,
                    fontSize: 13,
                    fontWeight: "700",
                  }}
                >
                  {t("modals.newTrackerProject")}
                </Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <TextInput
                    value={projName}
                    onChangeText={setProjName}
                    placeholder={t("modals.projectNamePlaceholder")}
                    placeholderTextColor={theme.colors.foregroundMuted}
                    style={{
                      flex: 2,
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      borderRadius: 8,
                      backgroundColor: theme.colors.surface2,
                      color: theme.colors.foreground,
                      fontSize: 13,
                    }}
                  />
                  <TextInput
                    value={projPrefix}
                    onChangeText={setProjPrefix}
                    placeholder={t("modals.prefixPlaceholder")}
                    placeholderTextColor={theme.colors.foregroundMuted}
                    style={{
                      flex: 1,
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      borderRadius: 8,
                      backgroundColor: theme.colors.surface2,
                      color: theme.colors.foreground,
                      fontSize: 13,
                    }}
                  />
                </View>

                <TextInput
                  value={projStages}
                  onChangeText={setProjStages}
                  placeholder={t("modals.stagesInputPlaceholder")}
                  placeholderTextColor={theme.colors.foregroundMuted}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 8,
                    borderRadius: 8,
                    backgroundColor: theme.colors.surface2,
                    color: theme.colors.foreground,
                    fontSize: 13,
                  }}
                />

                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                  {PROJECT_COLORS.map((color) => (
                    <Pressable
                      key={color}
                      accessibilityRole="button"
                      onPress={() => setProjColor(color)}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 5,
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 6,
                        borderWidth: 1,
                        borderColor:
                          projColor === color
                            ? theme.colors.accent
                            : theme.colors.border,
                        backgroundColor: theme.colors.surface2,
                      }}
                    >
                      <ProjectDot color={color} size={8} />
                      <Text
                        style={{
                          color: theme.colors.foreground,
                          fontSize: 11,
                        }}
                      >
                        {colorLabel(t, color)}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                {folders.length > 0 ? (
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setProjFolderId(null)}
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 6,
                        backgroundColor:
                          projFolderId === null
                            ? theme.colors.accent
                            : theme.colors.surface2,
                      }}
                    >
                      <Text
                        style={{
                          color:
                            projFolderId === null
                              ? theme.colors.accentForeground
                              : theme.colors.foreground,
                          fontSize: 11,
                        }}
                      >
                        {t("modals.noFolder")}
                      </Text>
                    </Pressable>
                    {folders.map((f) => (
                      <Pressable
                        key={f.id}
                        accessibilityRole="button"
                        onPress={() => setProjFolderId(f.id)}
                        style={{
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          borderRadius: 6,
                          backgroundColor:
                            projFolderId === f.id
                              ? theme.colors.accent
                              : theme.colors.surface2,
                        }}
                      >
                        <Text
                          style={{
                            color:
                              projFolderId === f.id
                                ? theme.colors.accentForeground
                                : theme.colors.foreground,
                            fontSize: 11,
                          }}
                        >
                          {f.name}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}

                {paseoProjects.length > 0 ? (
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                    {paseoProjects.map((pp) => (
                      <Pressable
                        key={pp.id}
                        accessibilityRole="button"
                        onPress={() =>
                          setProjLinkedId((prev) =>
                            prev === pp.id ? null : pp.id,
                          )
                        }
                        style={{
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          borderRadius: 6,
                          backgroundColor:
                            projLinkedId === pp.id
                              ? theme.colors.accent
                              : theme.colors.surface2,
                        }}
                      >
                        <Text
                          style={{
                            color:
                              projLinkedId === pp.id
                                ? theme.colors.accentForeground
                                : theme.colors.foreground,
                            fontSize: 11,
                          }}
                        >
                          {t("modals.linkPrefix", { name: pp.name })}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}

                <Pressable
                  accessibilityRole="button"
                  onPress={() => void handleCreateProject()}
                  style={{
                    paddingVertical: 9,
                    borderRadius: 8,
                    backgroundColor: theme.colors.accent,
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      color: theme.colors.accentForeground,
                      fontSize: 13,
                      fontWeight: "700",
                    }}
                  >
                    {t("modals.createProjectButton")}
                  </Text>
                </Pressable>
              </View>

              {/* Folders */}
              <View
                style={{
                  padding: 12,
                  borderRadius: 10,
                  backgroundColor: theme.colors.surface1,
                  borderWidth: 1,
                  borderColor: theme.colors.border,
                  gap: 8,
                }}
              >
                <Text
                  style={{
                    color: theme.colors.foreground,
                    fontSize: 13,
                    fontWeight: "700",
                  }}
                >
                  {t("modals.foldersTitle", { count: folders.length })}
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                  {folders.map((f) => (
                    <View
                      key={f.id}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 6,
                        backgroundColor: theme.colors.surface2,
                      }}
                    >
                      <Text
                        style={{ color: theme.colors.foreground, fontSize: 12 }}
                      >
                        {f.name}
                      </Text>
                      <Pressable
                        accessibilityRole="button"
                        onPress={async () => {
                          await deleteFolder({ folderId: f.id });
                          invalidateAll();
                        }}
                      >
                        <Icon
                          name="X"
                          size={12}
                          color={theme.colors.foregroundMuted}
                        />
                      </Pressable>
                    </View>
                  ))}
                </View>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <TextInput
                    value={newFolderName}
                    onChangeText={setNewFolderName}
                    placeholder={t("modals.newFolderPlaceholder")}
                    placeholderTextColor={theme.colors.foregroundMuted}
                    style={{
                      flex: 1,
                      paddingHorizontal: 10,
                      paddingVertical: 7,
                      borderRadius: 8,
                      backgroundColor: theme.colors.surface2,
                      color: theme.colors.foreground,
                      fontSize: 12,
                    }}
                  />
                  <Pressable
                    accessibilityRole="button"
                    onPress={async () => {
                      if (!newFolderName.trim()) return;
                      await createFolder({ name: newFolderName.trim() });
                      setNewFolderName("");
                      invalidateAll();
                    }}
                    style={{
                      paddingHorizontal: 12,
                      justifyContent: "center",
                      borderRadius: 8,
                      backgroundColor: theme.colors.surface2,
                    }}
                  >
                    <Text
                      style={{
                        color: theme.colors.foreground,
                        fontSize: 12,
                        fontWeight: "600",
                      }}
                    >
                      {t("modals.addFolder")}
                    </Text>
                  </Pressable>
                </View>
              </View>

              {/* Project Labels */}
              {projects.length > 0 ? (
                <View
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    backgroundColor: theme.colors.surface1,
                    borderWidth: 1,
                    borderColor: theme.colors.border,
                    gap: 8,
                  }}
                >
                  <Text
                    style={{
                      color: theme.colors.foreground,
                      fontSize: 13,
                      fontWeight: "700",
                    }}
                  >
                    {t("modals.projectLabelsTitle")}
                  </Text>
                  <View
                    style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}
                  >
                    {projects.map((p) => (
                      <Pressable
                        key={p.id}
                        accessibilityRole="button"
                        onPress={() => setSelectedProjForLabels(p.id)}
                        style={{
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          borderRadius: 6,
                          backgroundColor:
                            selectedProjForLabels === p.id
                              ? theme.colors.accent
                              : theme.colors.surface2,
                        }}
                      >
                        <Text
                          style={{
                            color:
                              selectedProjForLabels === p.id
                                ? theme.colors.accentForeground
                                : theme.colors.foreground,
                            fontSize: 11,
                          }}
                        >
                          {p.prefix}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  <View
                    style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}
                  >
                    {projectLabels.map((l) => (
                      <Pressable
                        key={l.id}
                        accessibilityRole="button"
                        onPress={async () => {
                          await deleteLabel({ labelId: l.id });
                          invalidateAll();
                        }}
                      >
                        <LabelPill
                          name={`${l.name} ×`}
                          color={l.color}
                          theme={theme}
                        />
                      </Pressable>
                    ))}
                  </View>
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <TextInput
                      value={newLabelName}
                      onChangeText={setNewLabelName}
                      placeholder={t("modals.labelNamePlaceholder")}
                      placeholderTextColor={theme.colors.foregroundMuted}
                      style={{
                        flex: 1,
                        paddingHorizontal: 10,
                        paddingVertical: 7,
                        borderRadius: 8,
                        backgroundColor: theme.colors.surface2,
                        color: theme.colors.foreground,
                        fontSize: 12,
                      }}
                    />
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        const idx = PROJECT_COLORS.indexOf(
                          newLabelColor as (typeof PROJECT_COLORS)[number],
                        );
                        setNewLabelColor(
                          PROJECT_COLORS[(idx + 1) % PROJECT_COLORS.length]!,
                        );
                      }}
                      style={{
                        paddingHorizontal: 10,
                        justifyContent: "center",
                        borderRadius: 8,
                        backgroundColor: theme.colors.surface2,
                      }}
                    >
                      <ProjectDot color={newLabelColor} size={10} />
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      onPress={async () => {
                        if (!selectedProjForLabels || !newLabelName.trim())
                          return;
                        await createLabel({
                          projectId: selectedProjForLabels,
                          name: newLabelName.trim(),
                          color: newLabelColor,
                        });
                        setNewLabelName("");
                        invalidateAll();
                      }}
                      style={{
                        paddingHorizontal: 12,
                        justifyContent: "center",
                        borderRadius: 8,
                        backgroundColor: theme.colors.surface2,
                      }}
                    >
                      <Text
                        style={{
                          color: theme.colors.foreground,
                          fontSize: 12,
                          fontWeight: "600",
                        }}
                      >
                        {t("modals.addLabel")}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </View>
          ) : (
            /* Presets Tab */
            <View style={{ gap: 14 }}>
              {presets.map((preset) => (
                <View
                  key={preset.id}
                  style={{
                    padding: 10,
                    borderRadius: 8,
                    backgroundColor: theme.colors.surface2,
                    gap: 4,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <Text
                      style={{
                        color: theme.colors.foreground,
                        fontSize: 13,
                        fontWeight: "700",
                      }}
                    >
                      {preset.name}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={async () => {
                        await deletePreset({ presetId: preset.id });
                        invalidateAll();
                      }}
                    >
                      <Icon
                        name="Trash2"
                        size={13}
                        color={theme.colors.statusDanger}
                      />
                    </Pressable>
                  </View>
                  <Text
                    style={{
                      color: theme.colors.foregroundMuted,
                      fontSize: 11,
                    }}
                  >
                    {preset.providerId}/{preset.modelId} ·{" "}
                    {t("modals.presetMetaReasoning", {
                      level: reasoningLabel(t, preset.reasoningLevel),
                    })}{" "}
                    · {permissionModeLabel(t, preset.permissionMode)} ·{" "}
                    {preset.environmentKind === "new-worktree"
                      ? `${t("modals.presetMetaWorktree")}${preset.baseBranch ? ` (${preset.baseBranch})` : ""}`
                      : t("modals.presetMetaProjectDefault")}
                    {preset.checkIn
                      ? ` · ${t("modals.presetMetaCheckIn", {
                          label: checkInLabel(t, preset.checkIn),
                        })}`
                      : ""}
                  </Text>
                  {preset.instructions ? (
                    <Text
                      numberOfLines={2}
                      style={{
                        color: theme.colors.foregroundMuted,
                        fontSize: 11,
                      }}
                    >
                      {preset.instructions}
                    </Text>
                  ) : null}
                </View>
              ))}

              <View
                style={{
                  padding: 12,
                  borderRadius: 10,
                  backgroundColor: theme.colors.surface1,
                  borderWidth: 1,
                  borderColor: theme.colors.border,
                  gap: 10,
                }}
              >
                <Text
                  style={{
                    color: theme.colors.foreground,
                    fontSize: 13,
                    fontWeight: "700",
                  }}
                >
                  {t("modals.newExecutionPreset")}
                </Text>

                <TextInput
                  value={presetName}
                  onChangeText={setPresetName}
                  placeholder={t("modals.presetNamePlaceholder")}
                  placeholderTextColor={theme.colors.foregroundMuted}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 8,
                    borderRadius: 8,
                    backgroundColor: theme.colors.surface2,
                    color: theme.colors.foreground,
                    fontSize: 13,
                  }}
                />

                {providerCatalog.length > 0 ? (
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                    {providerCatalog
                      .filter((p) => p.available)
                      .map((p) => (
                        <Pressable
                          key={p.id}
                          accessibilityRole="button"
                          onPress={() => {
                            setPresetProvider(p.id);
                            if (p.models[0]) {
                              setPresetModel(p.models[0].id);
                            }
                          }}
                          style={{
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            borderRadius: 6,
                            backgroundColor:
                              presetProvider === p.id
                                ? theme.colors.accent
                                : theme.colors.surface2,
                          }}
                        >
                          <Text
                            style={{
                              color:
                                presetProvider === p.id
                                  ? theme.colors.accentForeground
                                  : theme.colors.foreground,
                              fontSize: 11,
                            }}
                          >
                            {p.id}
                          </Text>
                        </Pressable>
                      ))}
                  </View>
                ) : null}

                <View style={{ flexDirection: "row", gap: 8 }}>
                  <TextInput
                    value={presetProvider}
                    onChangeText={setPresetProvider}
                    placeholder={t("modals.providerPlaceholder")}
                    placeholderTextColor={theme.colors.foregroundMuted}
                    style={{
                      flex: 1,
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      borderRadius: 8,
                      backgroundColor: theme.colors.surface2,
                      color: theme.colors.foreground,
                      fontSize: 12,
                    }}
                  />
                  <TextInput
                    value={presetModel}
                    onChangeText={setPresetModel}
                    placeholder={t("modals.modelPlaceholder")}
                    placeholderTextColor={theme.colors.foregroundMuted}
                    style={{
                      flex: 2,
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      borderRadius: 8,
                      backgroundColor: theme.colors.surface2,
                      color: theme.colors.foreground,
                      fontSize: 12,
                    }}
                  />
                </View>

                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                  {(["low", "medium", "high"] as const).map((level) => (
                    <Pressable
                      key={level}
                      accessibilityRole="button"
                      onPress={() => setPresetReasoning(level)}
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 6,
                        backgroundColor:
                          presetReasoning === level
                            ? theme.colors.accent
                            : theme.colors.surface2,
                      }}
                    >
                      <Text
                        style={{
                          color:
                            presetReasoning === level
                              ? theme.colors.accentForeground
                              : theme.colors.foreground,
                          fontSize: 11,
                        }}
                      >
                        {t("modals.reasoningChip", {
                          level: reasoningLabel(t, level),
                        })}
                      </Text>
                    </Pressable>
                  ))}
                  {PRESET_PERMISSION_MODES.map((mode) => (
                    <Pressable
                      key={mode}
                      accessibilityRole="button"
                      onPress={() => setPresetPermission(mode)}
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 6,
                        backgroundColor:
                          presetPermission === mode
                            ? theme.colors.accent
                            : theme.colors.surface2,
                      }}
                    >
                      <Text
                        style={{
                          color:
                            presetPermission === mode
                              ? theme.colors.accentForeground
                              : theme.colors.foreground,
                          fontSize: 11,
                        }}
                      >
                        {permissionModeLabel(t, mode)}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <View style={{ flexDirection: "row", gap: 6 }}>
                  {(
                    [
                      ["project-default", t("modals.envProjectDefault")],
                      ["new-worktree", t("modals.envNewWorktree")],
                    ] as const
                  ).map(([kind, label]) => (
                    <Pressable
                      key={kind}
                      accessibilityRole="button"
                      onPress={() => setPresetEnvironment(kind)}
                      style={{
                        flex: 1,
                        paddingVertical: 6,
                        borderRadius: 6,
                        alignItems: "center",
                        backgroundColor:
                          presetEnvironment === kind
                            ? theme.colors.accent
                            : theme.colors.surface2,
                      }}
                    >
                      <Text
                        style={{
                          color:
                            presetEnvironment === kind
                              ? theme.colors.accentForeground
                              : theme.colors.foreground,
                          fontSize: 11,
                          fontWeight: "600",
                        }}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                {presetEnvironment === "new-worktree" ? (
                  <TextInput
                    value={presetBaseBranch}
                    onChangeText={setPresetBaseBranch}
                    placeholder={t("modals.baseBranchPlaceholder")}
                    placeholderTextColor={theme.colors.foregroundMuted}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 7,
                      borderRadius: 8,
                      backgroundColor: theme.colors.surface2,
                      color: theme.colors.foreground,
                      fontSize: 12,
                    }}
                  />
                ) : null}

                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                  {CHECK_IN_CRONS.map((cron) => {
                    const label = checkInLabel(t, cron);
                    return (
                      <Pressable
                        key={cron ?? "off"}
                        accessibilityRole="button"
                        onPress={() => setPresetCheckIn(cron)}
                        style={{
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          borderRadius: 6,
                          backgroundColor:
                            presetCheckIn === cron
                              ? theme.colors.accent
                              : theme.colors.surface2,
                        }}
                      >
                        <Text
                          style={{
                            color:
                              presetCheckIn === cron
                                ? theme.colors.accentForeground
                                : theme.colors.foreground,
                            fontSize: 11,
                          }}
                        >
                          {t("modals.checkInChip", { label })}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <TextInput
                  value={presetInstructions}
                  onChangeText={setPresetInstructions}
                  multiline
                  placeholder={t("modals.instructionsPlaceholder")}
                  placeholderTextColor={theme.colors.foregroundMuted}
                  style={{
                    minHeight: 60,
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    borderRadius: 8,
                    backgroundColor: theme.colors.surface2,
                    color: theme.colors.foreground,
                    fontSize: 12,
                    textAlignVertical: "top",
                  }}
                />

                <Pressable
                  accessibilityRole="button"
                  onPress={() => void handleCreatePreset()}
                  style={{
                    paddingVertical: 9,
                    borderRadius: 8,
                    backgroundColor: theme.colors.accent,
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      color: theme.colors.accentForeground,
                      fontSize: 13,
                      fontWeight: "700",
                    }}
                  >
                    {t("modals.createPresetButton")}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Modal.Content>
    </Modal>
  );
}
