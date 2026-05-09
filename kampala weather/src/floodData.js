const floodZones = [
  {
    id: 'zone-1',
    name: 'Ndeeba Flood Zone',
    description: 'Low-lying area prone to overflow during heavy rain.',
    severity: 'high',
    color: '#dc2626',
    center: { latitude: 0.2953, longitude: 32.5382 },
    coordinates: [
      { latitude: 0.2995, longitude: 32.5421 },
      { latitude: 0.2920, longitude: 32.5425 },
      { latitude: 0.2910, longitude: 32.5340 },
      { latitude: 0.2975, longitude: 32.5330 },
    ],
  },
  {
    id: 'zone-2',
    name: 'Kibuye Road Flood Area',
    description: 'A frequent waterlogged route connecting central Kampala.',
    severity: 'medium',
    color: '#f59e0b',
    center: { latitude: 0.3173, longitude: 32.5771 },
    coordinates: [
      { latitude: 0.3198, longitude: 32.5805 },
      { latitude: 0.3166, longitude: 32.5784 },
      { latitude: 0.3154, longitude: 32.5736 },
      { latitude: 0.3176, longitude: 32.5715 },
    ],
  },
  {
    id: 'zone-3',
    name: 'Mengo-Nsambya Flood Risk',
    description: 'Area next to drainage lines that floods with heavy rainfall.',
    severity: 'medium',
    color: '#f59e0b',
    center: { latitude: 0.3160, longitude: 32.5750 },
    coordinates: [
      { latitude: 0.3182, longitude: 32.5775 },
      { latitude: 0.3152, longitude: 32.5788 },
      { latitude: 0.3143, longitude: 32.5745 },
      { latitude: 0.3169, longitude: 32.5734 },
    ],
  },
  {
    id: 'zone-4',
    name: 'Bwaise and Kawempe Flash Flood Zone',
    description: 'Older drainage system with known flash flooding during storms.',
    severity: 'high',
    color: '#dc2626',
    center: { latitude: 0.3560, longitude: 32.5680 },
    coordinates: [
      { latitude: 0.3590, longitude: 32.5720 },
      { latitude: 0.3540, longitude: 32.5725 },
      { latitude: 0.3530, longitude: 32.5650 },
      { latitude: 0.3570, longitude: 32.5635 },
    ],
  },
];

export default floodZones;
