import { RotateCcw, X } from 'lucide-react';
import {
  BG_SWATCHES,
  DEFAULT_SETTINGS,
  FONT_OPTIONS,
  LITURGICAL_RUBRIC_SWATCHES,
  SECONDARY_SWATCHES,
  TEXT_SWATCHES,
  THEME_PRESETS,
} from '../data/defaults';
import type { ReaderSettings } from '../types/liturgy';

interface AppearanceDrawerProps {
  isOpen: boolean;
  settings: ReaderSettings;
  onUpdate: (patch: Partial<ReaderSettings>) => void;
  onReset: () => void;
  onClose: () => void;
}

interface ColorControlProps {
  label: string;
  value: string;
  swatches: Array<{ label: string; hex: string }>;
  onChange: (hex: string) => void;
}

function ColorControl({ label, value, swatches, onChange }: ColorControlProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium" style={{ color: 'var(--reader-text)' }}>
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          <input
            type="color"
            value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#000000'}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            aria-label={`${label} color picker`}
            className="w-7 h-7 rounded-md cursor-pointer border-0 p-0 bg-transparent"
          />
          <input
            type="text"
            value={value}
            onChange={(e) => {
              const v = e.target.value.trim();
              if (/^#[0-9a-fA-F]{0,6}$/.test(v)) onChange(v);
            }}
            aria-label={`${label} hex value`}
            className="w-[78px] px-2 py-1 text-[12px] rounded-lg border tabular-nums uppercase"
            style={{
              backgroundColor: 'var(--reader-bg)',
              borderColor: 'var(--reader-border)',
              color: 'var(--reader-text)',
              fontFamily: '"IBM Plex Mono", monospace',
            }}
          />
        </div>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        {swatches.map((sw) => {
          const active = value.toLowerCase() === sw.hex.toLowerCase();
          return (
            <button
              key={sw.hex}
              type="button"
              onClick={() => onChange(sw.hex)}
              title={sw.label}
              aria-label={`Set ${label} to ${sw.label}`}
              className="w-7 h-7 rounded-full cursor-pointer transition-transform hover:scale-105"
              style={{
                backgroundColor: sw.hex,
                border: active
                  ? '2px solid var(--reader-rubric)'
                  : '1px solid rgba(128,128,128,0.35)',
                boxShadow: active ? '0 0 0 2px var(--reader-bg) inset' : undefined,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

export function AppearanceDrawer({
  isOpen,
  settings,
  onUpdate,
  onReset,
  onClose,
}: AppearanceDrawerProps) {
  if (!isOpen) return null;

  const applyPreset = (presetId: (typeof THEME_PRESETS)[number]['id']) => {
    const preset = THEME_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onUpdate({
      themePreset: preset.id,
      bgColor: preset.bgColor,
      surfaceColor: preset.surfaceColor,
      textColor: preset.textColor,
      secondaryColor: preset.secondaryColor,
      rubricColor: preset.rubricColor,
      isDark: preset.isDark,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Appearance and Typography Settings"
    >
      <button
        type="button"
        aria-label="Close appearance drawer"
        onClick={onClose}
        className="absolute inset-0 bg-black/40 cursor-pointer"
      />

      <div
        className="relative w-full max-w-lg rounded-t-3xl border-t shadow-2xl max-h-[88vh] flex flex-col animate-sheet-up"
        style={{
          backgroundColor: 'var(--reader-bg)',
          borderColor: 'var(--reader-border)',
          color: 'var(--reader-text)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 pt-3 pb-3 border-b shrink-0"
          style={{ borderColor: 'var(--reader-border)' }}
        >
          <h2 className="text-[17px] font-semibold" style={{ fontFamily: 'var(--reader-font-en)' }}>
            Typography &amp; Colors
          </h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-2.5 rounded-lg text-[12.5px] font-medium cursor-pointer hover:opacity-75"
              style={{ color: 'var(--reader-secondary)' }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close settings"
              className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-full cursor-pointer hover:opacity-75"
              style={{ color: 'var(--reader-secondary)' }}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Pinned Live Preview Card */}
        <div
          className="px-5 py-3 border-b shrink-0"
          style={{
            backgroundColor: 'var(--reader-surface)',
            borderColor: 'var(--reader-border)',
          }}
        >
          <div className="reader-text-en leading-snug">
            <span className="rubric-text font-semibold mr-1.5">℣.</span>
            Lord, make haste to help me.
          </div>
          <div className="reader-text-ipa mt-0.5">
            /lɔːrd, meɪk heɪst tuː hɛlp miː/
          </div>
          <div className="reader-text-vi mt-0.5">
            Lạy Chúa, xin mau phù giúp con.
          </div>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto px-5 py-4 space-y-6 pb-8">

          {/* Theme Presets */}
          <section className="space-y-2.5">
            <h3 className="text-[12.5px] font-semibold" style={{ color: 'var(--reader-secondary)' }}>
              Theme Presets
            </h3>
            <div className="grid grid-cols-5 gap-2">
              {THEME_PRESETS.map((preset) => {
                const active = settings.themePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className="flex flex-col items-center gap-1.5 p-1.5 rounded-xl border cursor-pointer transition-colors"
                    style={{
                      borderColor: active ? 'var(--reader-rubric)' : 'var(--reader-border)',
                      backgroundColor: active ? 'var(--reader-surface)' : 'transparent',
                    }}
                  >
                    <span
                      className="w-full h-7 rounded-lg flex items-center justify-center text-[12px] font-semibold border"
                      style={{
                        backgroundColor: preset.bgColor,
                        color: preset.textColor,
                        borderColor: 'rgba(128,128,128,0.22)',
                        fontFamily: 'var(--reader-font-en)',
                      }}
                    >
                      Aa
                    </span>
                    <span
                      className="text-[10.5px] font-medium leading-tight text-center"
                      style={{ color: active ? 'var(--reader-rubric)' : 'var(--reader-secondary)' }}
                    >
                      {preset.name.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Font Family */}
          <section className="space-y-3">
            <h3 className="text-[12.5px] font-semibold" style={{ color: 'var(--reader-secondary)' }}>
              Font Families
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[12.5px] font-medium block">English Text</span>
                <select
                  value={settings.englishFont}
                  onChange={(e) => onUpdate({ englishFont: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl border text-[14px] cursor-pointer"
                  style={{
                    backgroundColor: 'var(--reader-surface)',
                    borderColor: 'var(--reader-border)',
                    color: 'var(--reader-text)',
                  }}
                >
                  {FONT_OPTIONS.map((opt) => (
                    <option key={opt.family} value={opt.family}>
                      {opt.label} ({opt.category})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[12.5px] font-medium block">Vietnamese / Secondary</span>
                <select
                  value={settings.secondaryFont}
                  onChange={(e) => onUpdate({ secondaryFont: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl border text-[14px] cursor-pointer"
                  style={{
                    backgroundColor: 'var(--reader-surface)',
                    borderColor: 'var(--reader-border)',
                    color: 'var(--reader-text)',
                  }}
                >
                  {FONT_OPTIONS.map((opt) => (
                    <option key={opt.family} value={opt.family}>
                      {opt.label} ({opt.category})
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          {/* Size & Spacing */}
          <section className="space-y-4">
            <h3 className="text-[12.5px] font-semibold" style={{ color: 'var(--reader-secondary)' }}>
              Size &amp; Spacing
            </h3>

            {/* Quick A- / A+ English size */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium">English Size</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdate({ englishSize: Math.max(14, settings.englishSize - 1) })}
                    aria-label="Decrease font size"
                    className="min-w-[38px] min-h-[34px] rounded-lg border text-[13px] font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--reader-surface)',
                      borderColor: 'var(--reader-border)',
                    }}
                  >
                    A-
                  </button>
                  <span className="text-[13px] tabular-nums w-11 text-center font-medium">
                    {settings.englishSize}px
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdate({ englishSize: Math.min(28, settings.englishSize + 1) })}
                    aria-label="Increase font size"
                    className="min-w-[38px] min-h-[34px] rounded-lg border text-[13px] font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--reader-surface)',
                      borderColor: 'var(--reader-border)',
                    }}
                  >
                    A+
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={14}
                max={28}
                step={1}
                value={settings.englishSize}
                onChange={(e) => onUpdate({ englishSize: Number(e.target.value) })}
                aria-label="English font size slider"
                className="w-full liturgy-slider"
              />
            </div>

            {/* Secondary ratio */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-medium">Secondary Text (VI / IPA)</span>
                <span className="tabular-nums" style={{ color: 'var(--reader-secondary)' }}>
                  {Math.round(settings.secondarySizeRatio * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.1}
                step={0.02}
                value={settings.secondarySizeRatio}
                onChange={(e) => onUpdate({ secondarySizeRatio: Number(e.target.value) })}
                aria-label="Secondary text relative size"
                className="w-full liturgy-slider"
              />
            </div>

            {/* IPA opacity */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-medium">IPA Opacity</span>
                <span className="tabular-nums" style={{ color: 'var(--reader-secondary)' }}>
                  {Math.round(settings.ipaOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.45}
                max={1}
                step={0.05}
                value={settings.ipaOpacity}
                onChange={(e) => onUpdate({ ipaOpacity: Number(e.target.value) })}
                aria-label="IPA opacity"
                className="w-full liturgy-slider"
              />
            </div>

            {/* Line height */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-medium">Line Height</span>
                <span className="tabular-nums" style={{ color: 'var(--reader-secondary)' }}>
                  {settings.lineHeight.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={1.4}
                max={2.1}
                step={0.04}
                value={settings.lineHeight}
                onChange={(e) => onUpdate({ lineHeight: Number(e.target.value) })}
                aria-label="Line height"
                className="w-full liturgy-slider"
              />
            </div>

            {/* Letter spacing */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-medium">Letter Spacing</span>
                <span className="tabular-nums" style={{ color: 'var(--reader-secondary)' }}>
                  {settings.letterSpacing.toFixed(2)}em
                </span>
              </div>
              <input
                type="range"
                min={-0.02}
                max={0.06}
                step={0.01}
                value={settings.letterSpacing}
                onChange={(e) => onUpdate({ letterSpacing: Number(e.target.value) })}
                aria-label="Letter spacing"
                className="w-full liturgy-slider"
              />
            </div>

            {/* Weight & Align */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="space-y-1.5">
                <span className="text-[12.5px] font-medium block">Text Weight</span>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl" style={{ backgroundColor: 'var(--reader-surface)' }}>
                  {([400, 500] as const).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onUpdate({ textWeight: w })}
                      className="min-h-[34px] rounded-lg text-[12.5px] font-medium cursor-pointer"
                      style={
                        settings.textWeight === w
                          ? { backgroundColor: 'var(--reader-bg)', color: 'var(--reader-text)' }
                          : { color: 'var(--reader-secondary)' }
                      }
                    >
                      {w === 400 ? 'Regular' : 'Medium'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[12.5px] font-medium block">Alignment</span>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl" style={{ backgroundColor: 'var(--reader-surface)' }}>
                  {(['left', 'justify'] as const).map((align) => (
                    <button
                      key={align}
                      type="button"
                      onClick={() => onUpdate({ textAlign: align })}
                      className="min-h-[34px] rounded-lg text-[12.5px] font-medium cursor-pointer capitalize"
                      style={
                        settings.textAlign === align
                          ? { backgroundColor: 'var(--reader-bg)', color: 'var(--reader-text)' }
                          : { color: 'var(--reader-secondary)' }
                      }
                    >
                      {align === 'left' ? 'Left' : 'Justify'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Custom Colors */}
          <section className="space-y-4 pt-2 border-t" style={{ borderColor: 'var(--reader-border)' }}>
            <h3 className="text-[12.5px] font-semibold" style={{ color: 'var(--reader-secondary)' }}>
              Custom Colors
            </h3>
            <ColorControl
              label="Background"
              value={settings.bgColor}
              swatches={BG_SWATCHES}
              onChange={(hex) =>
                onUpdate({
                  bgColor: hex,
                  surfaceColor:
                    hex.toLowerCase() === '#000000'
                      ? '#121214'
                      : hex.toLowerCase() === '#161618'
                        ? '#202024'
                        : DEFAULT_SETTINGS.surfaceColor,
                  themePreset: 'custom',
                })
              }
            />
            <ColorControl
              label="Main English Text"
              value={settings.textColor}
              swatches={TEXT_SWATCHES}
              onChange={(hex) => onUpdate({ textColor: hex, themePreset: 'custom' })}
            />
            <ColorControl
              label="Secondary Text (VI / IPA)"
              value={settings.secondaryColor}
              swatches={SECONDARY_SWATCHES}
              onChange={(hex) => onUpdate({ secondaryColor: hex, themePreset: 'custom' })}
            />
            <ColorControl
              label="Rubric / Accent"
              value={settings.rubricColor}
              swatches={LITURGICAL_RUBRIC_SWATCHES}
              onChange={(hex) => onUpdate({ rubricColor: hex, themePreset: 'custom' })}
            />
          </section>
        </div>
      </div>
    </div>
  );
}
