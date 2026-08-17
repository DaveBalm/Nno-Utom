import { calculateDistance } from './distance';

export function agenticFilter(dataset, query, userLocation) {
  const queryLower = query.toLowerCase();
  
  // 1. Initial string match for category, categories array, or name
  let matches = dataset.filter(r => {
    const primaryCatMatch = r.categoryName && r.categoryName.toLowerCase().includes(queryLower);
    const arrayCatMatch = r.categories && r.categories.some(c => c.toLowerCase().includes(queryLower));
    const titleMatch = r.title && r.title.toLowerCase().includes(queryLower);
    
    return primaryCatMatch || arrayCatMatch || titleMatch;
  });

  // 2. Open Now Check (Very basic heuristic for demo, a real one would parse days)
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const today = days[new Date().getDay()];
  
  matches = matches.map(m => {
    let isOpenNow = false;
    if (m.openingHours) {
      const todayHours = m.openingHours.find(h => h.day === today);
      if (todayHours && (todayHours.hours === 'Open 24 hours' || !todayHours.hours.includes('Closed'))) {
        isOpenNow = true;
      }
    } else {
      // If no hours provided, assume open for the sake of the demo
      isOpenNow = true;
    }
    return { ...m, isOpenNow };
  });

  // 3. Score & Distance Calculation
  matches = matches.map(m => {
    let distance = Infinity;
    if (userLocation && m.location && m.location.lat && m.location.lng) {
      distance = calculateDistance(userLocation.lat, userLocation.lng, m.location.lat, m.location.lng);
    }
    return { ...m, distance };
  });

  // 4. Sorting Rule: Top 3 Strategy.
  // Sort by Distance first (if location is enabled), then by totalScore descending
  matches.sort((a, b) => {
    if (userLocation && a.distance !== Infinity && b.distance !== Infinity) {
      // If both have distance, prioritize closer ones within a threshold (e.g., 10km)
      if (Math.abs(a.distance - b.distance) > 5) {
        return a.distance - b.distance;
      }
    }
    // Fallback to highest rating
    const scoreA = a.totalScore || 0;
    const scoreB = b.totalScore || 0;
    return scoreB - scoreA;
  });

  // Top 3 to 5 results
  return matches.slice(0, 4);
}
