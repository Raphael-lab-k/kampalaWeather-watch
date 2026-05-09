const trafficData = [
  {
    id: 'traffic-1',
    zone: 'zone-1',
    roadName: 'Ndeeba Main Road',
    latitude: 0.2953,
    longitude: 32.5382,
    level: 'light', // light, moderate, heavy, congested, blocked
    congestionLevel: 0, // 0-100% where 100 is completely blocked
    averageSpeed: 45, // km/h
    normalSpeed: 50, // km/h
    vehicles: 120,
  },
  {
    id: 'traffic-2',
    zone: 'zone-2',
    roadName: 'Kibuye Road',
    latitude: 0.3173,
    longitude: 32.5771,
    level: 'moderate',
    congestionLevel: 35,
    averageSpeed: 25,
    normalSpeed: 45,
    vehicles: 280,
  },
  {
    id: 'traffic-3',
    zone: 'zone-3',
    roadName: 'Mengo Hill Road',
    latitude: 0.3160,
    longitude: 32.5750,
    level: 'light',
    congestionLevel: 15,
    averageSpeed: 40,
    normalSpeed: 50,
    vehicles: 95,
  },
  {
    id: 'traffic-4',
    zone: 'zone-4',
    roadName: 'Bwaise-Kawempe Corridor',
    latitude: 0.3560,
    longitude: 32.5680,
    level: 'heavy',
    congestionLevel: 65,
    averageSpeed: 12,
    normalSpeed: 40,
    vehicles: 450,
  },
  {
    id: 'traffic-5',
    zone: 'zone-1',
    roadName: 'Ndeeba Bypass',
    latitude: 0.2940,
    longitude: 32.5320,
    level: 'light',
    congestionLevel: 10,
    averageSpeed: 48,
    normalSpeed: 50,
    vehicles: 85,
  },
  {
    id: 'traffic-6',
    zone: 'zone-2',
    roadName: 'Kibuye Alternative Route',
    latitude: 0.3185,
    longitude: 32.5710,
    level: 'moderate',
    congestionLevel: 40,
    averageSpeed: 22,
    normalSpeed: 45,
    vehicles: 310,
  },
];

export function getTrafficStatus(traffic) {
  if (traffic.level === 'blocked') {
    return {
      status: 'blocked',
      color: '#1f2937',
      label: 'BLOCKED',
      icon: '🚫',
      delayMinutes: 'N/A',
    };
  }
  if (traffic.level === 'congested') {
    return {
      status: 'congested',
      color: '#dc2626',
      label: 'CONGESTED',
      icon: '🔴',
      delayMinutes: Math.round((traffic.normalSpeed - traffic.averageSpeed) / traffic.averageSpeed * 30),
    };
  }
  if (traffic.level === 'heavy') {
    return {
      status: 'heavy',
      color: '#f59e0b',
      label: 'HEAVY',
      icon: '🟠',
      delayMinutes: Math.round((traffic.normalSpeed - traffic.averageSpeed) / traffic.averageSpeed * 20),
    };
  }
  if (traffic.level === 'moderate') {
    return {
      status: 'moderate',
      color: '#eab308',
      label: 'MODERATE',
      icon: '🟡',
      delayMinutes: Math.round((traffic.normalSpeed - traffic.averageSpeed) / traffic.averageSpeed * 10),
    };
  }
  return {
    status: 'light',
    color: '#10b981',
    label: 'LIGHT',
    icon: '🟢',
    delayMinutes: 0,
  };
}

export function updateTrafficBasedOnWeather(weather, roadBlocks) {
  // Update traffic levels based on weather and road blocks
  const updated = trafficData.map((traffic) => {
    let newLevel = 'light';
    let newCongestion = 10;
    let newSpeed = traffic.normalSpeed;

    // If road is blocked due to flooding, set traffic to blocked
    if (roadBlocks.some((block) => block.triggerZone === traffic.zone)) {
      return {
        ...traffic,
        level: 'blocked',
        congestionLevel: 100,
        averageSpeed: 0,
        vehicles: Math.floor(traffic.vehicles * 0.3), // Some vehicles turn back
      };
    }

    // Adjust based on rainfall
    if (weather?.extremeRainfallNext2h) {
      newLevel = 'congested';
      newCongestion = 70;
      newSpeed = traffic.normalSpeed * 0.25;
    } else if (weather?.heavyRainNext12h) {
      newLevel = 'heavy';
      newCongestion = 55;
      newSpeed = traffic.normalSpeed * 0.35;
    } else if (weather?.moderateRainNext12h) {
      newLevel = 'moderate';
      newCongestion = 40;
      newSpeed = traffic.normalSpeed * 0.55;
    } else {
      // Normal conditions with some variation
      newLevel = 'light';
      newCongestion = Math.random() * 20;
      newSpeed = traffic.normalSpeed * (0.9 + Math.random() * 0.1);
    }

    return {
      ...traffic,
      level: newLevel,
      congestionLevel: Math.round(newCongestion),
      averageSpeed: Math.round(newSpeed),
      vehicles: Math.floor(traffic.vehicles * (1 + (Math.random() - 0.5) * 0.3)),
    };
  });

  return updated;
}

export default trafficData;
