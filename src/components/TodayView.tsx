import { ArrowRight, BookOpen, ExternalLink, RefreshCw } from 'lucide-react';
import { HOUR_OPTIONS, OFFICIAL_LINKS } from '../data/defaults';
import type { HourId, LiturgicalDay } from '../types/liturgy';
import { formatDisplayDate, getVestmentMeta } from '../utils/liturgy';
import sanctuaryImage from '../assets/images/liturgy_sanctuary_morning_1797930375237.jpg';
import { PWAInstallCard } from './PWAInstallCard';

interface TodayViewProps {
  selectedDate: string;
  day: LiturgicalDay | null;
  loading: boolean;
  error: string | null;
  suggestedHour: HourId;
  onRefresh: () => void;
  onOpenHour: (hour: HourId) => void;
  onOpenMass: () => void;
}

const SANCTUARY_IMAGE = sanctuaryImage;

export function TodayView({
  selectedDate,
  day,
  loading,
  error,
  suggestedHour,
  onRefresh,
  onOpenHour,
  onOpenMass,
}: TodayViewProps) {
  const vestment = getVestmentMeta(day?.vestmentColor ?? 'green');
  const suggestedMeta = HOUR_OPTIONS.find((h) => h.id === suggestedHour) ?? HOUR_OPTIONS[2];
  const visibleHours = HOUR_OPTIONS.filter(
    (h) => !h.optional || Boolean(day?.availableHours?.includes(h.id))
  );

  return (
    <div className="px-4 py-4 space-y-6">
      {/* Liturgical Hero Card */}
      <section
        className="relative overflow-hidden rounded-3xl border"
        style={{
          borderColor: 'var(--reader-border)',
          backgroundColor: '#1E1B18',
        }}
      >
        <img
          src={SANCTUARY_IMAGE}
          alt="Open linen-bound breviary prayer book beside a lit beeswax candle in morning light"
          referrerPolicy="no-referrer"
          className="w-full h-[210px] object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(18,15,12,0.18) 0%, rgba(18,15,12,0.68) 58%, rgba(18,15,12,0.92) 100%)',
          }}
        />
        <div className="absolute inset-x-0 bottom-0 p-4 text-[#FAF7F2] space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[12px] text-[#E6DFD3]">
            <span>{formatDisplayDate(selectedDate, false)}</span>
            {day && (
              <span className="inline-flex items-center gap-1.5 shrink-0">
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block border"
                  style={{ backgroundColor: vestment.swatch, borderColor: 'rgba(255,255,255,0.55)' }}
                  aria-hidden="true"
                />
                <span>{vestment.label}</span>
              </span>
            )}
          </div>

          {loading && !day ? (
            <div className="space-y-2 py-1">
              <div className="h-6 w-4/5 rounded bg-white/20 animate-pulse" />
              <div className="h-3.5 w-2/3 rounded bg-white/15 animate-pulse" />
            </div>
          ) : (
            <>
              <h1
                className="text-[23px] leading-tight font-semibold tracking-tight"
                style={{ fontFamily: 'var(--reader-font-en)', textWrap: 'balance' }}
              >
                {day?.title || 'Daily Liturgical Office'}
              </h1>
              {day && (
                <p className="text-[12.5px] text-[#DFD7CA]">
                  {[day.rank, day.season, day.weekLabel, day.psalterWeek].filter(Boolean).join(' · ')}
                </p>
              )}
            </>
          )}
        </div>
      </section>

      {/* Error Banner */}
      {error && (
        <div
          className="p-4 rounded-2xl border space-y-2.5"
          style={{
            backgroundColor: 'var(--reader-surface)',
            borderColor: 'var(--reader-border)',
          }}
          role="alert"
        >
          <p className="text-[14px]" style={{ color: 'var(--reader-rubric)' }}>
            {error}
          </p>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl text-[13.5px] font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--reader-rubric)', color: '#FFFFFF' }}
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Primary Action: Suggested Current Hour */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[12.5px] font-semibold" style={{ color: 'var(--reader-secondary)' }}>
            Suggested for This Hour
          </h2>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Refresh today's liturgical calendar"
            className="inline-flex items-center gap-1 text-[12px] font-medium cursor-pointer hover:opacity-75 disabled:opacity-40"
            style={{ color: 'var(--reader-secondary)' }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenHour(suggestedMeta.id)}
          className="w-full text-left p-4 rounded-2xl border flex items-center justify-between gap-3 cursor-pointer transition-transform duration-150 active:scale-[0.99]"
          style={{
            backgroundColor: 'var(--reader-surface)',
            borderColor: 'var(--reader-border)',
          }}
        >
          <div className="space-y-0.5 min-w-0">
            <p className="text-[12px] italic" style={{ color: 'var(--reader-rubric)', fontFamily: 'var(--reader-font-en)' }}>
              {suggestedMeta.latinTitle} · {suggestedMeta.timeRange}
            </p>
            <p
              className="text-[20px] font-semibold leading-snug"
              style={{ fontFamily: 'var(--reader-font-en)', color: 'var(--reader-text)' }}
            >
              Pray {suggestedMeta.title}
            </p>
            <p className="text-[13px]" style={{ color: 'var(--reader-secondary)' }}>
              {suggestedMeta.description}
            </p>
          </div>
          <span
            className="w-11 h-11 rounded-xl shrink-0 flex items-center justify-center"
            style={{ backgroundColor: 'var(--reader-rubric)', color: '#FFFFFF' }}
          >
            <ArrowRight className="w-5 h-5" />
          </span>
        </button>
      </section>

      {/* Daily Mass Quick Card */}
      <section>
        <button
          type="button"
          onClick={onOpenMass}
          className="w-full text-left py-3.5 px-4 rounded-2xl border flex items-center justify-between gap-3 cursor-pointer transition-opacity hover:opacity-85"
          style={{
            backgroundColor: 'var(--reader-bg)',
            borderColor: 'var(--reader-border)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center"
              style={{ backgroundColor: 'var(--reader-surface)', color: 'var(--reader-rubric)' }}
            >
              <BookOpen className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p
                className="text-[17px] font-semibold leading-tight"
                style={{ fontFamily: 'var(--reader-font-en)' }}
              >
                Daily Mass Readings
              </p>
              <p className="text-[12.5px] truncate" style={{ color: 'var(--reader-secondary)' }}>
                Readings · Psalm · Gospel
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 shrink-0" style={{ color: 'var(--reader-secondary)' }} />
        </button>
      </section>

      {/* All Hours List */}
      <section className="space-y-2">
        <h2 className="text-[12.5px] font-semibold" style={{ color: 'var(--reader-secondary)' }}>
          Liturgy of the Hours
        </h2>
        <div
          className="rounded-2xl border divide-y overflow-hidden"
          style={{
            borderColor: 'var(--reader-border)',
            backgroundColor: 'var(--reader-bg)',
          }}
        >
          {visibleHours.map((hour) => (
            <button
              key={hour.id}
              type="button"
              onClick={() => onOpenHour(hour.id)}
              className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:opacity-80 transition-opacity min-h-[54px]"
              style={{ borderColor: 'var(--reader-border)' }}
            >
              <div className="min-w-0">
                <p
                  className="text-[16px] font-medium leading-snug"
                  style={{ fontFamily: 'var(--reader-font-en)', color: 'var(--reader-text)' }}
                >
                  {hour.title}
                </p>
                <p className="text-[12px]" style={{ color: 'var(--reader-secondary)' }}>
                  {hour.latinTitle} · {hour.timeRange}
                </p>
              </div>
              <ArrowRight className="w-4 h-4 shrink-0" style={{ color: 'var(--reader-secondary)' }} />
            </button>
          ))}
        </div>
      </section>

      {/* Saint of the Day & Reflection */}
      {day && (day.saintBrief || day.dailyReflection) && (
        <section
          className="p-4 rounded-2xl space-y-3"
          style={{ backgroundColor: 'var(--reader-surface)' }}
        >
          {day.saintBrief && (
            <div className="space-y-1">
              <h2 className="text-[12.5px] font-semibold" style={{ color: 'var(--reader-rubric)' }}>
                Liturgical Theme &amp; Saint
              </h2>
              <p className="reader-text-en" style={{ fontSize: 'calc(var(--reader-size-en) * 0.92)' }}>
                {day.saintBrief}
              </p>
            </div>
          )}
          {day.dailyReflection && (
            <div className="pt-2.5 border-t space-y-1" style={{ borderColor: 'var(--reader-border)' }}>
              <h3 className="text-[12px] font-medium" style={{ color: 'var(--reader-secondary)' }}>
                For Quiet Reflection
              </h3>
              <p className="text-[14px] italic leading-relaxed" style={{ color: 'var(--reader-secondary)', fontFamily: 'var(--reader-font-en)' }}>
                {day.dailyReflection}
              </p>
            </div>
          )}
        </section>
      )}

      {/* Official Sources */}
      <section className="space-y-2 pb-4">
        <h2 className="text-[12.5px] font-semibold" style={{ color: 'var(--reader-secondary)' }}>
          Official Full Texts &amp; Audio
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          <a
            href={OFFICIAL_LINKS.divineOffice}
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-xl border flex items-center justify-between gap-2 text-[13px] font-medium hover:opacity-80 transition-opacity"
            style={{
              borderColor: 'var(--reader-border)',
              color: 'var(--reader-text)',
            }}
          >
            <span className="truncate">DivineOffice.org</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--reader-rubric)' }} />
          </a>
          <a
            href={OFFICIAL_LINKS.iBreviary}
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-xl border flex items-center justify-between gap-2 text-[13px] font-medium hover:opacity-80 transition-opacity"
            style={{
              borderColor: 'var(--reader-border)',
              color: 'var(--reader-text)',
            }}
          >
            <span className="truncate">iBreviary Mass</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--reader-rubric)' }} />
          </a>
        </div>
        <p className="text-[11.5px] leading-relaxed" style={{ color: 'var(--reader-secondary)' }}>
          Tip: If iBreviary opens in Italian, open its menu and switch language to English.
        </p>

        {day?.sources && day.sources.length > 0 && (
          <div className="pt-2 space-y-1">
            <p className="text-[11.5px] font-medium" style={{ color: 'var(--reader-secondary)' }}>
              Verified references:
            </p>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11.5px]">
              {day.sources.slice(0, 4).map((src) => (
                <a
                  key={src.url}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:opacity-75 truncate max-w-[220px]"
                  style={{ color: 'var(--reader-secondary)' }}
                >
                  {src.title || new URL(src.url).hostname}
                </a>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Install on iPhone / Mobile Home Screen */}
      <PWAInstallCard compact />
    </div>
  );
}
