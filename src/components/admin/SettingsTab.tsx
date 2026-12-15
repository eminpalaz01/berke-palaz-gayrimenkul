"use client"

import { useCallback, useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import toast from "react-hot-toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/hooks/utils"
import {
  SETTING_FIELDS,
  SETTING_GROUPS,
  type SettingField,
} from "@/lib/settings-schema"

type Values = Record<string, unknown>

const CARD = "bg-white dark:bg-slate-800 rounded-lg shadow-lg"

function Switch({
  id,
  checked,
  onChange,
  labelledBy,
}: {
  id: string
  checked: boolean
  onChange: (next: boolean) => void
  labelledBy: string
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-800",
        checked ? "bg-blue-600" : "bg-gray-300 dark:bg-slate-600"
      )}
    >
      <span
        className={cn(
          "inline-block h-5 w-5 rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-5" : "translate-x-0.5"
        )}
      />
    </button>
  )
}

function ListInput({
  id,
  value,
  onCommit,
}: {
  id: string
  value: string[]
  onCommit: (next: string[]) => void
}) {
  const [text, setText] = useState(value.join(", "))
  return (
    <Input
      id={id}
      value={text}
      onChange={(e) => {
        setText(e.target.value)
        onCommit(
          e.target.value
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        )
      }}
    />
  )
}

export function SettingsTab() {
  const [values, setValues] = useState<Values>({})
  const [original, setOriginal] = useState<Values>({})
  const [serverCompanyEnabled, setServerCompanyEnabled] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  // Bumped on discard so uncontrolled-text inputs (lists) remount with original values
  const [resetKey, setResetKey] = useState(0)

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    setLoadError(null)
    try {
      const res = await fetch("/api/admin/settings", { cache: "no-store" })
      const data = await res.json()
      if (!res.ok || !data.success) throw new Error(data.error || "Ayarlar yüklenemedi")
      setValues(data.values)
      setOriginal(data.values)
      setServerCompanyEnabled(Boolean(data.companyEnabled))
      setResetKey((k) => k + 1)
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Ayarlar yüklenemedi")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const localCompanyEnabled = values["company.enabled"] === true
  // Company fields are only loaded when the stored toggle is on; hide them the
  // moment the user switches it off locally.
  const showCompanyFields = serverCompanyEnabled && localCompanyEnabled

  const setValue = (key: string, value: unknown) =>
    setValues((prev) => ({ ...prev, [key]: value }))

  const isChanged = (field: SettingField): boolean => {
    const key = field.key
    if (!(key in values)) return false
    // An emptied number field means "unchanged"; the server rejects ''
    if (field.type === "number" && values[key] === "") return false
    // Company-only edits are not sent while company is off
    if (field.requiresCompany && !localCompanyEnabled) return false
    return JSON.stringify(values[key]) !== JSON.stringify(original[key])
  }

  const changedValues = (): Values => {
    const changed: Values = {}
    for (const field of SETTING_FIELDS) {
      if (isChanged(field)) changed[field.key] = values[field.key]
    }
    return changed
  }

  const changeCount = Object.keys(changedValues()).length
  const dirty = changeCount > 0

  const handleDiscard = () => {
    setValues(original)
    setResetKey((k) => k + 1)
  }

  const handleSave = async () => {
    const changed = changedValues()
    if (Object.keys(changed).length === 0) return
    setSaving(true)
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ values: changed }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) throw new Error(data.error || "Kaydedilemedi")
      toast.success("Kaydedildi. Değişikliklerin sitede görünmesi birkaç dakika sürebilir.")
      await load(true)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Kaydedilemedi")
    } finally {
      setSaving(false)
    }
  }

  const scrollToGroup = (id: string) => {
    document.getElementById(`settings-group-${id}`)?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    })
  }

  const renderField = (field: SettingField) => {
    const value = values[field.key]
    const id = `setting-${field.key}`
    const changed = isChanged(field)

    if (field.type === "boolean") {
      const labelId = `${id}-label`
      return (
        <div
          key={field.key}
          className="flex items-start justify-between gap-4 rounded-lg border border-gray-200 dark:border-slate-700 p-3 md:col-span-2"
        >
          <div className="min-w-0">
            <p id={labelId} className="text-sm font-medium dark:text-white">
              {field.label}
              {changed && <ChangedMark />}
            </p>
            {field.help && (
              <p className="text-xs text-gray-600 dark:text-slate-400 mt-0.5">{field.help}</p>
            )}
          </div>
          <Switch
            id={id}
            checked={value === true}
            onChange={(next) => setValue(field.key, next)}
            labelledBy={labelId}
          />
        </div>
      )
    }

    let input: React.ReactNode
    if (field.type === "list") {
      input = (
        <ListInput
          key={resetKey}
          id={id}
          value={Array.isArray(value) ? (value as string[]) : []}
          onCommit={(next) => setValue(field.key, next)}
        />
      )
    } else if (field.type === "textarea") {
      input = (
        <Textarea
          id={id}
          rows={2}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => setValue(field.key, e.target.value)}
        />
      )
    } else if (field.type === "number") {
      input = (
        <Input
          id={id}
          type="number"
          min={0}
          inputMode="numeric"
          value={typeof value === "number" ? value : ""}
          onChange={(e) =>
            setValue(field.key, e.target.value === "" ? "" : Number(e.target.value))
          }
        />
      )
    } else {
      input = (
        <Input
          id={id}
          type={field.type === "url" ? "url" : "text"}
          value={typeof value === "string" ? value : typeof value === "number" ? String(value) : ""}
          onChange={(e) => setValue(field.key, e.target.value)}
        />
      )
    }

    return (
      <div
        key={field.key}
        className={cn("space-y-1", field.type === "textarea" && "md:col-span-2")}
      >
        <label htmlFor={id} className="block text-sm font-medium dark:text-white">
          {field.label}
          {changed && <ChangedMark />}
        </label>
        {input}
        {field.help && (
          <p className="text-xs text-gray-600 dark:text-slate-400">{field.help}</p>
        )}
      </div>
    )
  }

  if (loading) {
    return (
      <div className={cn(CARD, "p-6 flex items-center gap-3 dark:text-white")}>
        <Loader2 className="h-5 w-5 animate-spin" /> Ayarlar yükleniyor...
      </div>
    )
  }

  if (loadError) {
    return (
      <div className={cn(CARD, "p-6 space-y-3")}>
        <p className="text-red-600" role="alert">{loadError}</p>
        <Button onClick={() => load()}>Tekrar dene</Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold dark:text-white">Site ayarları</h3>
        <p className="text-sm text-gray-600 dark:text-slate-400">
          Sitede görünen iletişim, şirket ve sosyal medya bilgileri.
        </p>
      </div>

      {/* Group shortcuts */}
      <nav
        aria-label="Ayar grupları"
        className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1"
      >
        {SETTING_GROUPS.map((group) => (
          <button
            key={group.id}
            type="button"
            onClick={() => scrollToGroup(group.id)}
            className="shrink-0 rounded-full border border-gray-300 dark:border-slate-600 px-3 py-1 text-sm text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {group.title}
          </button>
        ))}
      </nav>

      {SETTING_GROUPS.map((group) => {
        const fields = SETTING_FIELDS.filter((f) => f.group === group.id)
        const visible = fields.filter((f) => !f.requiresCompany || showCompanyFields)
        const hiddenCompanyFields = fields.length > visible.length
        // Put switches first so a group's on/off control leads the section
        const ordered = [
          ...visible.filter((f) => f.type === "boolean"),
          ...visible.filter((f) => f.type !== "boolean"),
        ]

        return (
          <section
            key={group.id}
            id={`settings-group-${group.id}`}
            aria-labelledby={`settings-group-${group.id}-title`}
            className={cn(CARD, "p-6 space-y-5 scroll-mt-24")}
          >
            <div>
              <h4
                id={`settings-group-${group.id}-title`}
                className="text-base font-semibold dark:text-white"
              >
                {group.title}
              </h4>
              <p className="text-sm text-gray-600 dark:text-slate-400">{group.description}</p>
            </div>

            {ordered.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                {ordered.map(renderField)}
              </div>
            )}

            {hiddenCompanyFields && (
              <p className="rounded-lg bg-gray-50 dark:bg-slate-700/50 p-3 text-sm text-gray-600 dark:text-slate-300">
                {localCompanyEnabled && !serverCompanyEnabled
                  ? "Şirket alanlarını düzenlemek için önce Kaydet'e basın. Alanlar kayıttan sonra burada açılır."
                  : "Şirket alanlarını görmek için \"Şirket var\" seçeneğini açın."}
              </p>
            )}
          </section>
        )
      })}

      {/* Save bar: only while there are unsaved changes */}
      {dirty && (
        <div
          role="region"
          aria-label="Kaydedilmemiş değişiklikler"
          className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 dark:border-blue-900 bg-white/95 dark:bg-slate-800/95 backdrop-blur px-4 py-3 shadow-xl"
        >
          <p className="text-sm font-medium dark:text-white">
            {changeCount} değişiklik kaydedilmedi
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleDiscard} disabled={saving}>
              Vazgeç
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {saving ? "Kaydediliyor..." : "Kaydet"}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function ChangedMark() {
  return (
    <span
      className="ml-2 inline-block h-2 w-2 rounded-full bg-blue-600 align-middle"
      title="Kaydedilmedi"
      aria-label="Kaydedilmedi"
    />
  )
}
