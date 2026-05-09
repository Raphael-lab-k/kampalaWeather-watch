const waterLevelStations = [
  {
    id: 'station-1',
    name: 'Ndeeba Monitoring Post',
    zone: 'zone-1',
    latitude: 0.2953,
    longitude: 32.5382,
    normalLevel: 0.5, // meters above baseline
    warningLevel: 1.2, // meters - triggers warning
    criticalLevel: 1.8, // meters - triggers road blocks
    currentLevel: 0.5, // Will be updated by API or simulation
    lastUpdated: new Date().toISOString(),
    description: 'Main drain overflow point in Ndeeba',
  },
  {
    id: 'station-2',
    name: 'Kibuye Junction Gauge',
    zone: 'zone-2',
    latitude: 0.3173,
    longitude: 32.5771,
    normalLevel: 0.4,
    warningLevel: 1.0,
    criticalLevel: 1.5,
    currentLevel: 0.4,
    lastUpdated: new Date().toISOString(),
    description: 'Road overflow measurement at Kibuye Road',
  },
  {
    id: 'station-3',
    name: 'Mengo Drainage Monitor',
    zone: 'zone-3',
    latitude: 0.3160,
    longitude: 32.5750,
    normalLevel: 0.3,
    warningLevel: 0.9,
    criticalLevel: 1.4,
    currentLevel: 0.3,
    lastUpdated: new Date().toISOString(),
    description: 'Secondary drain monitoring near Mengo',
  },
  {
    id: 'station-4',
    name: 'Bwaise Flash Flood Post',
    zone: 'zone-4',
    latitude: 0.3560,
    longitude: 32.5680,
    normalLevel: 0.6,
    warningLevel: 1.3,
    criticalLevel: 2.0,
    currentLevel: 0.6,
    lastUpdated: new Date().toISOString(),
    description: 'Main flash flood hotspot in Bwaise-Kawempe corridor',
  },
];

export function getWaterLevelStatus(station) {
  if (station.currentLevel >= station.criticalLevel) {
    return {
      status: 'critical',
      color: '#dc2626',
      label: 'CRITICAL',
      message: 'Water level CRITICAL - Road closures in effect',
    };
  }
  if (station.currentLevel >= station.warningLevel) {
    return {
      status: 'warning',
      color: '#f59e0b',
      label: 'WARNING',
      message: 'Water level at WARNING threshold - Flooding likely',
    };
  }
  return {
    status: 'normal',
    color: '#10b981',
    label: 'NORMAL',
    message: 'Water level normal - Safe to travel',
  };
}

export function getWaterLevelPercentage(station) {
  return (station.currentLevel / station.criticalLevel) * 100;
}

export default waterLevelStations;
