const emergencyContacts = [
  {
    id: 'police',
    name: 'Police Emergency',
    number: '999',
    description: 'Report crimes, accidents, or request immediate assistance',
    icon: '🚔',
    category: 'emergency',
    priority: 1,
  },
  {
    id: 'fire',
    name: 'Fire & Rescue',
    number: '112',
    description: 'Fire emergencies, building collapses, or rescue operations',
    icon: '🚒',
    category: 'emergency',
    priority: 1,
  },
  {
    id: 'ambulance',
    name: 'Ambulance',
    number: '112',
    description: 'Medical emergencies requiring immediate transport',
    icon: '🚑',
    category: 'emergency',
    priority: 1,
  },
  {
    id: 'traffic-police',
    name: 'Traffic Police',
    number: '0800111222',
    description: 'Road accidents, traffic violations, or road assistance',
    icon: '🚦',
    category: 'traffic',
    priority: 2,
  },
  {
    id: 'kampala-council',
    name: 'Kampala City Council',
    number: '0800599466',
    description: 'City services, drainage issues, or municipal emergencies',
    icon: '🏛️',
    category: 'municipal',
    priority: 2,
  },
  {
    id: 'red-cross',
    name: 'Uganda Red Cross',
    number: '0800100011',
    description: 'Disaster response, humanitarian aid, and emergency relief',
    icon: '🩸',
    category: 'humanitarian',
    priority: 2,
  },
  {
    id: 'mulago-hospital',
    name: 'Mulago Hospital',
    number: '0414594594',
    description: 'Major referral hospital for critical medical cases',
    icon: '🏥',
    category: 'medical',
    priority: 3,
  },
  {
    id: 'meteo-uganda',
    name: 'Meteorological Dept',
    number: '041320262',
    description: 'Weather information and severe weather warnings',
    icon: '🌤️',
    category: 'weather',
    priority: 3,
  },
];

export function getEmergencyContactsByCategory(category) {
  return emergencyContacts.filter(contact => contact.category === category);
}

export function getPriorityContacts() {
  return emergencyContacts.filter(contact => contact.priority === 1);
}

export default emergencyContacts;