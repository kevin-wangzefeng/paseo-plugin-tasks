import * as pluginClient from "@getpaseo/plugin/client";
import type { PluginClientContext } from "@getpaseo/plugin/client";
import type {
  PresetPermissionMode,
  TaskPriority,
  TaskSort,
  TaskStatus,
  TaskThreadLiveStatus,
} from "../shared/constants";
import { en, zhCN } from "./i18n-resources";

type EnResource = typeof en;

type Join<K, P> = K extends string
  ? P extends string
    ? `${K}.${P}`
    : never
  : never;

type LeafKeys<T> = {
  [K in keyof T]: T[K] extends string
    ? K & string
    : T[K] extends Record<string, unknown>
      ? Join<K & string, LeafKeys<T[K]>>
      : never;
}[keyof T];

export type TranslationKey = LeafKeys<EnResource>;
export type Translator = (
  key: TranslationKey,
  opts?: Record<string, string | number>,
) => string;

interface NativeMessages {
  message(key: string, opts?: Record<string, unknown>): unknown;
}

interface PaseoI18nApi {
  defineTranslations?: (input: {
    resources: Record<string, unknown>;
  }) => NativeMessages;
  useTranslation?: (messages: NativeMessages) => {
    locale: string;
    t: Translator;
  };
}

const i18nApi = pluginClient as unknown as PaseoI18nApi;

let i18nClient: PluginClientContext | null = null;
export function setI18nClient(client: PluginClientContext) {
  i18nClient = client;
}

function lookup(resource: Record<string, unknown>, key: string): string {
  let cur: unknown = resource;
  for (const part of key.split(".")) {
    if (!cur || typeof cur !== "object") return key;
    cur = (cur as Record<string, unknown>)[part];
  }
  return typeof cur === "string" ? cur : key;
}

function interpolate(
  template: string,
  opts?: Record<string, string | number>,
): string {
  if (!opts) return template;
  return template.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_, raw: string) => {
    const val = opts[raw.trim()];
    return val === undefined || val === null ? "" : String(val);
  });
}

function detectCurrentLocale(): string {
  const clientLocale = (
    i18nClient as unknown as { i18n?: { locale?: string } } | null
  )?.i18n?.locale;
  if (typeof clientLocale === "string" && clientLocale) return clientLocale;
  try {
    const loc = Intl?.DateTimeFormat?.().resolvedOptions?.().locale;
    if (typeof loc === "string" && loc) return loc;
  } catch {
    // ignore
  }
  return "en";
}

function translateWithLocale(
  key: TranslationKey,
  opts?: Record<string, string | number>,
  locale = detectCurrentLocale(),
): string {
  const dict = locale.toLowerCase().startsWith("zh") ? zhCN : en;
  return interpolate(
    lookup(dict as unknown as Record<string, unknown>, key),
    opts,
  );
}

function createNativeMessages(): NativeMessages | null {
  try {
    if (typeof i18nApi.defineTranslations !== "function") return null;
    if (
      typeof Intl === "undefined" ||
      typeof Intl.getCanonicalLocales !== "function"
    ) {
      return null;
    }
    return i18nApi.defineTranslations({
      resources: {
        en,
        "zh-CN": zhCN,
      },
    });
  } catch {
    return null;
  }
}

const nativeMessages = createNativeMessages();

/** Returns a reactive PluginMessage when Paseo i18n is available, else a localized string. */
export function label(key: TranslationKey): string {
  if (nativeMessages) {
    return nativeMessages.message(key) as unknown as string;
  }
  return translateWithLocale(key);
}

/** Synchronous translation for imperative callbacks (pills, dynamic titles, etc.). */
export function tStatic(
  key: TranslationKey,
  opts?: Record<string, string | number>,
): string {
  return translateWithLocale(key, opts);
}

function useFallbackT(): { locale: string; t: Translator } {
  const locale = detectCurrentLocale();
  const t: Translator = (key, opts) => translateWithLocale(key, opts, locale);
  return { locale, t };
}

export function useT(): { locale: string; t: Translator } {
  if (nativeMessages && typeof i18nApi.useTranslation === "function") {
    return i18nApi.useTranslation(nativeMessages);
  }
  return useFallbackT();
}

export function statusLabel(t: Translator, status: TaskStatus): string {
  return t(`status.${status}`);
}

export function priorityLabel(t: Translator, priority: TaskPriority): string {
  return t(`priority.${priority}`);
}

export function sortLabel(t: Translator, sort: TaskSort): string {
  return t(`sort.${sort}`);
}

export function threadStatusLabel(
  t: Translator,
  status: TaskThreadLiveStatus | "waiting",
): string {
  return t(`threadStatus.${status}`);
}

export function colorLabel(t: Translator, color: string): string {
  const key = `color.${color.toLowerCase()}` as TranslationKey;
  const known = [
    "blue",
    "violet",
    "emerald",
    "orange",
    "rose",
    "amber",
    "cyan",
    "gray",
  ];
  return known.includes(color.toLowerCase()) ? t(key) : color;
}

export function permissionModeLabel(
  t: Translator,
  mode: PresetPermissionMode,
): string {
  switch (mode) {
    case "accept-edits":
      return t("modals.permissionAcceptEdits");
    case "auto":
      return t("modals.permissionAuto");
    case "full":
      return t("modals.permissionFull");
  }
}

export function reasoningLabel(t: Translator, level: string): string {
  if (level === "low") return t("modals.reasoningLow");
  if (level === "medium") return t("modals.reasoningMedium");
  if (level === "high") return t("modals.reasoningHigh");
  return level;
}

export function checkInLabel(t: Translator, cron: string | null): string {
  switch (cron) {
    case null:
      return t("modals.checkInOff");
    case "0 * * * *":
      return t("modals.checkInHourly");
    case "0 9 * * 1-5":
      return t("modals.checkInWeekdays9");
    case "0 9 * * *":
      return t("modals.checkInDaily9");
    default:
      return cron;
  }
}
