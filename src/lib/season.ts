export interface SeasonalGreeting {
  /** Short line for the home page */
  kicker: string;
  /** Longer line for the footer */
  footer: string;
}

/**
 * Returns the greeting for the current date in India, or null out of season.
 * 1–26 December: Christmas. 27 December – 6 January: New Year.
 * The snowfall, star lanterns and fairy lights follow the same dates.
 */
export function getSeasonalGreeting(now: Date = new Date()): SeasonalGreeting | null {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(now);
  const read = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const year = read('year');
  const month = read('month');
  const day = read('day');

  if (month === 12 && day <= 26) {
    return {
      kicker: 'Season’s Greetings from Kerala',
      footer: 'Merry Christmas & Warm Wishes from Kerala',
    };
  }
  if (month === 12 || (month === 1 && day <= 6)) {
    const newYear = month === 12 ? year + 1 : year;
    return {
      kicker: `Happy New Year ${newYear} from Kerala`,
      footer: `Happy New Year ${newYear} & Warm Wishes from Kerala`,
    };
  }
  return null;
}
