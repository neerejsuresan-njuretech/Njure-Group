import { useEffect, useState } from 'react';
import { getSeasonalGreeting, type SeasonalGreeting } from './season';

/** Today's greeting. Null in the pre-built page, so a greeting never outlives its season there. */
export function useSeason(): SeasonalGreeting | null {
  const [greeting, setGreeting] = useState<SeasonalGreeting | null>(null);
  useEffect(() => setGreeting(getSeasonalGreeting()), []);
  return greeting;
}
