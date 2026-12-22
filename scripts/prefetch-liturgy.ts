import fs from 'fs';
import path from 'path';
import type { HourId } from '../src/types/liturgy.ts';
import { formatIsoDate, shiftIsoDate } from '../src/utils/liturgy.ts';
import { fetchLiveDivineOfficeHour, fetchLiveIBreviaryMass } from '../src/utils/officialSources.ts';
import { computeLiturgicalDay } from '../src/utils/romanCalendar.ts';

const HOURS: HourId[] = ['readings', 'lauds', 'daytime', 'vespers', 'compline'];

async function main() {
  const outRoot = path.resolve(process.cwd(), 'public', 'liturgy-data');
  fs.mkdirSync(outRoot, { recursive: true });

  const todayIso = process.env.PREFETCH_DATE || formatIsoDate(new Date());
  const daysBack = Number(process.env.PREFETCH_DAYS_BACK ?? 1);
  const daysForward = Number(process.env.PREFETCH_DAYS_FORWARD ?? 5);

  const dates: string[] = [];
  for (let offset = -daysBack; offset <= daysForward; offset += 1) {
    dates.push(shiftIsoDate(todayIso, offset));
  }

  console.log(`Prefetching authentic DivineOffice.org & iBreviary liturgy for ${dates.join(', ')}...`);

  for (const isoDate of dates) {
    const dayDir = path.join(outRoot, isoDate);
    fs.mkdirSync(dayDir, { recursive: true });
    const day = computeLiturgicalDay(isoDate);

    // Fetch all 5 Hours from DivineOffice.org in parallel for this day
    await Promise.all(
      HOURS.map(async (hour) => {
        try {
          const data = await fetchLiveDivineOfficeHour(isoDate, hour, day.title);
          fs.writeFileSync(
            path.join(dayDir, `hour-${hour}.json`),
            JSON.stringify(data),
            'utf8'
          );
          console.log(`  ✓ ${isoDate} hour-${hour} (${data.sections.length} sections)`);
        } catch (err) {
          console.warn(`  ! Skipped ${isoDate} hour-${hour}:`, (err as Error).message);
        }
      })
    );

    // Fetch Daily Mass Readings from iBreviary.com (English)
    try {
      const mass = await fetchLiveIBreviaryMass(isoDate, day.title);
      fs.writeFileSync(path.join(dayDir, 'mass.json'), JSON.stringify(mass), 'utf8');
      console.log(`  ✓ ${isoDate} mass (${mass.sections.length} sections)`);
    } catch (err) {
      console.warn(`  ! Skipped ${isoDate} mass:`, (err as Error).message);
    }
  }

  console.log('Prefetch complete.');
}

main().catch((err) => {
  console.error('Prefetch error:', err);
  process.exit(0); // Do not fail CI build if upstream website has transient downtime
});
