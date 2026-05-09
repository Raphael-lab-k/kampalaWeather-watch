const safeRoutes = [
  {
    id: 'route-1',
    name: 'Ndeeba Flood Bypass',
    nearZone: 'zone-1',
    description: 'Use outer roads around Ndeeba to avoid the frequent flooded stretch on the inner route.',
    color: '#2563eb',
    coordinates: [
      { latitude: 0.3030, longitude: 32.5500 },
      { latitude: 0.2990, longitude: 32.5410 },
      { latitude: 0.2960, longitude: 32.5390 },
      { latitude: 0.2940, longitude: 32.5345 },
      { latitude: 0.2925, longitude: 32.5320 },
    ],
    distanceKm: 2.8,
    estimatedTime: 12, // minutes at normal speed
    safetyScore: 85, // out of 100
    trafficSegments: ['traffic-1', 'traffic-5'], // IDs of traffic data
  },
  {
    id: 'route-2',
    name: 'Kibuye Safer Link',
    nearZone: 'zone-2',
    description: 'A gentler path east of the flood area that reduces low-lying road exposure.',
    color: '#047857',
    coordinates: [
      { latitude: 0.3225, longitude: 32.5855 },
      { latitude: 0.3205, longitude: 32.5790 },
      { latitude: 0.3185, longitude: 32.5740 },
      { latitude: 0.3170, longitude: 32.5710 },
    ],
    distanceKm: 1.9,
    estimatedTime: 8,
    safetyScore: 92,
    trafficSegments: ['traffic-2', 'traffic-6'],
  },
  {
    id: 'route-3',
    name: 'Bwaise Outer Route',
    nearZone: 'zone-4',
    description: 'Avoid the Bwaise-Kawempe flood corridor by staying on higher side roads.',
    color: '#c2410c',
    coordinates: [
      { latitude: 0.3620, longitude: 32.5755 },
      { latitude: 0.3590, longitude: 32.5715 },
      { latitude: 0.3560, longitude: 32.5670 },
      { latitude: 0.3530, longitude: 32.5655 },
    ],
    distanceKm: 3.2,
    estimatedTime: 15,
    safetyScore: 78,
    trafficSegments: ['traffic-4'],
  },
  {
    id: 'route-4',
    name: 'Downtown Safe Corridor',
    description: 'General safe route around central Kampala avoiding the main flood hotspots.',
    color: '#2563eb',
    defaultRoute: true,
    coordinates: [
      { latitude: 0.3490, longitude: 32.5920 },
      { latitude: 0.3445, longitude: 32.5870 },
      { latitude: 0.3400, longitude: 32.5815 },
      { latitude: 0.3360, longitude: 32.5770 },
    ],
    distanceKm: 2.1,
    estimatedTime: 10,
    safetyScore: 88,
    trafficSegments: ['traffic-3'],
  },
];

export function calculateRouteETA(route, trafficData) {
  let totalTime = route.estimatedTime;
  let totalDelay = 0;

  route.trafficSegments.forEach(trafficId => {
    const traffic = trafficData.find(t => t.id === trafficId);
    if (traffic) {
      const delay = Math.max(0, (traffic.normalSpeed - traffic.averageSpeed) / traffic.normalSpeed * route.estimatedTime);
      totalDelay += delay;
    }
  });

  return {
    baseTime: route.estimatedTime,
    delay: Math.round(totalDelay),
    totalTime: Math.round(totalTime + totalDelay),
    isDelayed: totalDelay > 5,
  };
}

export function getRouteTrafficStatus(route, trafficData) {
  const segments = route.trafficSegments.map(id => trafficData.find(t => t.id === id)).filter(Boolean);

  if (segments.length === 0) return { status: 'unknown', color: '#6b7280' };

  const worstSegment = segments.reduce((worst, current) => {
    const levels = { light: 1, moderate: 2, heavy: 3, congested: 4, blocked: 5 };
    return levels[current.level] > levels[worst.level] ? current : worst;
  });

  return {
    status: worstSegment.level,
    color: worstSegment.level === 'blocked' ? '#1f2937' :
           worstSegment.level === 'congested' ? '#dc2626' :
           worstSegment.level === 'heavy' ? '#f59e0b' :
           worstSegment.level === 'moderate' ? '#eab308' : '#10b981',
    icon: worstSegment.level === 'blocked' ? '🚫' :
          worstSegment.level === 'congested' ? '🔴' :
          worstSegment.level === 'heavy' ? '🟠' :
          worstSegment.level === 'moderate' ? '🟡' : '🟢',
  };
}

export default safeRoutes;
