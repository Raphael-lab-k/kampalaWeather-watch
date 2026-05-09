const roadBlocks = [
  {
    id: 'block-1',
    name: 'Ndeeba Main Road Block',
    triggerZone: 'zone-1',
    reason: 'Heavy flooding on main artery',
    severity: 'critical',
    coordinates: [
      { latitude: 0.2953, longitude: 32.5382 },
      { latitude: 0.2945, longitude: 32.5400 },
      { latitude: 0.2960, longitude: 32.5390 },
    ],
  },
  {
    id: 'block-2',
    name: 'Kibuye Road Block',
    triggerZone: 'zone-2',
    reason: 'Water level rising rapidly',
    severity: 'critical',
    coordinates: [
      { latitude: 0.3180, longitude: 32.5770 },
      { latitude: 0.3175, longitude: 32.5780 },
      { latitude: 0.3185, longitude: 32.5765 },
    ],
  },
  {
    id: 'block-3',
    name: 'Bwaise-Kawempe Corridor Block',
    triggerZone: 'zone-4',
    reason: 'Flash flood zone closure',
    severity: 'critical',
    coordinates: [
      { latitude: 0.3560, longitude: 32.5680 },
      { latitude: 0.3550, longitude: 32.5700 },
      { latitude: 0.3570, longitude: 32.5680 },
    ],
  },
  {
    id: 'block-4',
    name: 'Lower Kampala Street Block',
    triggerZone: 'zone-3',
    reason: 'Street waterlogging emergency',
    severity: 'critical',
    coordinates: [
      { latitude: 0.3160, longitude: 32.5750 },
      { latitude: 0.3155, longitude: 32.5760 },
      { latitude: 0.3165, longitude: 32.5745 },
    ],
  },
];

export default roadBlocks;
