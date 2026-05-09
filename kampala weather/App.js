import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ActivityIndicator, Button, Alert, Linking, ScrollView, TouchableOpacity } from 'react-native';
import MapView, { Marker, Polygon, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
import { fetchWeatherForecast } from './src/weather';
import floodZones from './src/floodData';
import safeRoutes, { calculateRouteETA, getRouteTrafficStatus } from './src/safeRoutes';
import roadBlocks from './src/roadBlocks';
import waterLevelStations, { getWaterLevelStatus, getWaterLevelPercentage } from './src/waterLevels';
import trafficData, { getTrafficStatus, updateTrafficBasedOnWeather } from './src/traffic';
import emergencyContacts, { getPriorityContacts } from './src/emergencyContacts';

const OPEN_WEATHER_API_KEY = '9a3482a51f084531e64eef2125a0c74d';
const DEFAULT_REGION = {
  latitude: 0.3476,
  longitude: 32.5825,
  latitudeDelta: 0.16,
  longitudeDelta: 0.16,
};

export default function App() {
  const [region, setRegion] = useState(DEFAULT_REGION);
  const [userLocation, setUserLocation] = useState(null);
  const [nearestZone, setNearestZone] = useState(null);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeRoadBlocks, setActiveRoadBlocks] = useState([]);
  const [waterLevels, setWaterLevels] = useState(waterLevelStations);
  const [traffic, setTraffic] = useState(trafficData);
  const [showRouteAlternatives, setShowRouteAlternatives] = useState(false);
  const [showEmergencyContacts, setShowEmergencyContacts] = useState(false);

  useEffect(() => {
    loadAppData();
  }, []);

  function getDistanceKm(lat1, lon1, lat2, lon2) {
    const toRad = (value) => (value * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function getClosestFloodZone(location) {
    const threshold = 1.5;
    const matches = floodZones
      .map((zone) => ({
        zone,
        distanceKm: getDistanceKm(location.latitude, location.longitude, zone.center.latitude, zone.center.longitude),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return matches[0] && matches[0].distanceKm <= threshold ? matches[0] : null;
  }

  async function loadAppData() {
    setLoading(true);
    setError(null);

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Location permission denied. Showing central Kampala map.');
        const fallbackZone = getClosestFloodZone(DEFAULT_REGION);
        setNearestZone(fallbackZone);
        setSelectedRoute(getSuggestedRoute(DEFAULT_REGION, fallbackZone));
        await fetchWeather(DEFAULT_REGION.latitude, DEFAULT_REGION.longitude);
        setLoading(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
      const { latitude, longitude } = location.coords;
      setUserLocation({ latitude, longitude });
      setRegion((prevRegion) => ({ ...prevRegion, latitude, longitude }));
      const currentNearestZone = getClosestFloodZone({ latitude, longitude });
      setNearestZone(currentNearestZone);
      setSelectedRoute(getSuggestedRoute({ latitude, longitude }, currentNearestZone));
      await fetchWeather(latitude, longitude);
    } catch (err) {
      setError('Unable to load location or weather. Showing default view.');
      const fallbackZone = getClosestFloodZone(DEFAULT_REGION);
      setNearestZone(fallbackZone);
      setSelectedRoute(getSuggestedRoute(DEFAULT_REGION, fallbackZone));
      await fetchWeather(DEFAULT_REGION.latitude, DEFAULT_REGION.longitude);
    } finally {
      setLoading(false);
    }
  }

  async function fetchWeather(lat, lon) {
    try {
      const data = await fetchWeatherForecast(lat, lon, OPEN_WEATHER_API_KEY);
      setWeather(data);
      
      // Update water levels based on weather
      updateWaterLevels(data);
      
      // Update traffic based on weather (will be called with road blocks after water levels)
    } catch (err) {
      setError('Weather service unavailable. Check your OpenWeatherMap API key.');
      setWeather(null);
      setActiveRoadBlocks([]);
    }
  }

  // Update traffic after every state change affecting road blocks
  useEffect(() => {
    if (weather) {
      updateTraffic(weather, activeRoadBlocks);
    }
  }, [activeRoadBlocks, weather]);

  function getSuggestedRoute(location, nearestZoneData) {
    if (nearestZoneData && nearestZoneData.zone) {
      const route = safeRoutes.find((route) => route.nearZone === nearestZoneData.zone.id);
      if (route) return route;
    }
    return safeRoutes.find((route) => route.defaultRoute) || safeRoutes[0];
  }

  function updateWaterLevels(weatherData) {
    // Simulate water level changes based on rainfall intensity
    const updated = waterLevels.map((station) => {
      let multiplier = 1.0;
      
      if (weatherData.extremeRainfallNext2h) {
        multiplier = 1.8; // Extreme rainfall causes significant rise
      } else if (weatherData.heavyRainNext12h) {
        multiplier = 1.4; // Heavy rain causes moderate rise
      } else if (weatherData.moderateRainNext12h) {
        multiplier = 1.1; // Moderate rain causes slight rise
      }
      
      return {
        ...station,
        currentLevel: Math.min(station.normalLevel * multiplier, station.criticalLevel * 1.2),
        lastUpdated: new Date().toISOString(),
      };
    });
    
    setWaterLevels(updated);
    
    // Check if any water level reached critical
    const criticalStations = updated.filter((s) => s.currentLevel >= s.criticalLevel);
    if (criticalStations.length > 0) {
      setActiveRoadBlocks(roadBlocks);
    } else {
      const warningStations = updated.filter((s) => s.currentLevel >= s.warningLevel);
      if (warningStations.length > 0 && weatherData.extremeRainfallNext2h) {
        setActiveRoadBlocks(roadBlocks);
      } else {
        setActiveRoadBlocks([]);
      }
    }
  }

  function updateTraffic(weatherData, blocks) {
    const updatedTraffic = updateTrafficBasedOnWeather(weatherData, blocks);
    setTraffic(updatedTraffic);
  }

  function handleSuggestRoute() {
    const location = userLocation || DEFAULT_REGION;
    const suggested = getSuggestedRoute(location, nearestZone);
    setSelectedRoute(suggested);
    setShowRouteAlternatives(true); // Show alternatives when suggesting routes
  }

  function handleEmergencyCall(contact) {
    const url = `tel:${contact.number}`;
    Linking.canOpenURL(url).then(supported => {
      if (supported) {
        Linking.openURL(url);
      } else {
        Alert.alert('Error', 'Phone calls are not supported on this device');
      }
    });
  }

  function renderFloodAlert() {
    if (!weather) return 'No weather data available.';

    const zoneMessage = nearestZone
      ? `Nearby flood zone: ${nearestZone.zone.name} (${nearestZone.distanceKm.toFixed(1)} km).`
      : 'No flood zone is within 1.5 km of your location.';

    // Critical road block warning
    if (activeRoadBlocks.length > 0) {
      return `🚨 ROAD BLOCKS ACTIVE: ${activeRoadBlocks.length} route(s) closed due to extreme flooding (80-100+ mm/2h rain). ${zoneMessage} DO NOT TRAVEL. Use only approved safe routes.`;
    }

    if (weather.stormNext12h) {
      return `Severe storm risk in the next 12 hours. ${zoneMessage} Seek higher ground and avoid low roads.`;
    }

    if (weather.heavyRainNext12h) {
      return `Heavy rain likely soon. ${zoneMessage} Avoid all red flood zones and travel only on safe routes.`;
    }

    if (weather.moderateRainNext12h) {
      return `Moderate rain is expected. ${zoneMessage} Expect slippery roads and possible waterlogging.`;
    }

    if (weather.rainHoursNext24h >= 2) {
      return `Rain is expected across the next day. ${zoneMessage} Watch for rising water in known flood hotspots.`;
    }

    return `Low flood alert. ${zoneMessage} Stay aware of the marked flood zones while moving around Kampala.`;
  }

  function openWeatherKeyHelp() {
    const url = 'https://openweathermap.org/api';
    Linking.openURL(url).catch(() => {
      Alert.alert('OpenWeatherMap', 'Visit https://openweathermap.org/api to get an API key.');
    });
  }

  const nearestZoneText = nearestZone
    ? `${nearestZone.zone.name} is about ${nearestZone.distanceKm.toFixed(1)} km from you.`
    : 'No flood zone is within 1.5 km of your location.';

  return (
    <View style={styles.container}>
      <MapView style={styles.map} region={region} showsUserLocation={true} followsUserLocation={false}>
        {floodZones.map((zone) => (
          <React.Fragment key={zone.id}>
            <Polygon
              coordinates={zone.coordinates}
              strokeColor={zone.color}
              fillColor={`${zone.color}55`}
              strokeWidth={2}
            />
            <Marker coordinate={zone.center} title={zone.name} description={zone.description} pinColor={zone.color} />
          </React.Fragment>
        ))}
        {selectedRoute ? (
          <Polyline
            coordinates={selectedRoute.coordinates}
            strokeColor={getRouteTrafficStatus(selectedRoute, traffic).color}
            strokeWidth={6}
            lineDashPattern={[0]}
          />
        ) : null}
        {activeRoadBlocks.map((block) => (
          <React.Fragment key={block.id}>
            <Marker
              coordinate={block.coordinates[0]}
              title={block.name}
              description={`${block.reason} - ROAD CLOSED`}
              pinColor="#1f2937"
            />
          </React.Fragment>
        ))}
        {waterLevels.map((station) => {
          const status = getWaterLevelStatus(station);
          return (
            <Marker
              key={station.id}
              coordinate={{ latitude: station.latitude, longitude: station.longitude }}
              title={station.name}
              description={`Water: ${station.currentLevel.toFixed(2)}m - ${status.label}`}
              pinColor={status.color}
            />
          );
        })}
        {traffic.map((road) => {
          const status = getTrafficStatus(road);
          return (
            <Marker
              key={road.id}
              coordinate={{ latitude: road.latitude, longitude: road.longitude }}
              title={road.roadName}
              description={`${status.label} - ${road.averageSpeed} km/h`}
              pinColor={status.color}
            />
          );
        })}
      </MapView>

      <View style={styles.panel}>
        <ScrollView contentContainerStyle={styles.panelContent}>
          <Text style={styles.title}>Kampala Flood Watch</Text>
          
          <View style={styles.emergencyContactsBox}>
            <TouchableOpacity 
              style={styles.emergencyContactsHeader}
              onPress={() => setShowEmergencyContacts(!showEmergencyContacts)}
            >
              <Text style={styles.emergencyContactsTitle}>
                🚨 Emergency Contacts {showEmergencyContacts ? '▼' : '▶'}
              </Text>
            </TouchableOpacity>
            
            {showEmergencyContacts && (
              <View style={styles.emergencyContactsList}>
                {getPriorityContacts().map((contact) => (
                  <TouchableOpacity
                    key={contact.id}
                    style={styles.emergencyContactItem}
                    onPress={() => handleEmergencyCall(contact)}
                  >
                    <View style={styles.emergencyContactInfo}>
                      <Text style={styles.emergencyContactIcon}>{contact.icon}</Text>
                      <View style={styles.emergencyContactDetails}>
                        <Text style={styles.emergencyContactName}>{contact.name}</Text>
                        <Text style={styles.emergencyContactNumber}>{contact.number}</Text>
                        <Text style={styles.emergencyContactDescription}>{contact.description}</Text>
                      </View>
                    </View>
                    <Text style={styles.callButton}>📞</Text>
                  </TouchableOpacity>
                ))}
                
                <TouchableOpacity
                  style={styles.viewAllContactsButton}
                  onPress={() => {
                    Alert.alert(
                      'All Emergency Contacts',
                      emergencyContacts.map(contact => 
                        `${contact.icon} ${contact.name}: ${contact.number}\n${contact.description}`
                      ).join('\n\n'),
                      [{ text: 'OK' }]
                    );
                  }}
                >
                  <Text style={styles.viewAllContactsText}>View All Contacts</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
          
          {loading && <ActivityIndicator size="large" color="#1e3a8a" />}
          {!loading && (
            <>
              <View style={styles.headerRow}>
                <Text style={styles.status}>{renderFloodAlert()}</Text>
              </View>
              <View style={styles.summaryBox}>
                <Text style={styles.summaryText}>{nearestZoneText}</Text>
                <Text style={styles.summaryText}>
                  {userLocation ? 'Using your current position.' : 'Using central Kampala as fallback.'}
                </Text>
              </View>
              {weather ? (
                <View style={styles.weatherBox}>
                  <Text style={styles.weatherTitle}>Weather</Text>
                  <Text>Location: Kampala / Current position</Text>
                  <Text>Temp: {weather.currentTemp.toFixed(1)}°C</Text>
                  <Text>Condition: {weather.condition}</Text>
                  <Text>Rain chance: {(weather.rainChance * 100).toFixed(0)}%</Text>
                  <Text>Alert level: {weather.floodAlertLevel?.toUpperCase() ?? 'UNKNOWN'}</Text>
                  <Text>{weather.rainSummary}</Text>
                  <Text>Forecasted rain windows: {weather.rainHoursNext24h} in next 24h</Text>
                </View>
              ) : (
                <Text style={styles.errorText}>Weather data not available.</Text>
              )}
              <View style={styles.waterLevelBox}>
                <Text style={styles.waterLevelTitle}>💧 Water Level Monitoring</Text>
                {waterLevels.map((station) => {
                  const status = getWaterLevelStatus(station);
                  const percentage = getWaterLevelPercentage(station);
                  return (
                    <View key={station.id} style={styles.waterLevelItem}>
                      <View style={styles.waterLevelHeader}>
                        <Text style={[styles.waterLevelStationName, { color: status.color }]}>
                          {station.name}
                        </Text>
                        <Text style={[styles.waterLevelStatus, { backgroundColor: status.color }]}>
                          {status.label}
                        </Text>
                      </View>
                      <View style={styles.waterLevelBar}>
                        <View
                          style={[
                            styles.waterLevelFill,
                            { width: `${Math.min(percentage, 100)}%`, backgroundColor: status.color },
                          ]}
                        />
                      </View>
                      <Text style={styles.waterLevelValue}>
                        {station.currentLevel.toFixed(2)}m / {station.criticalLevel}m (Critical)
                      </Text>
                    </View>
                  );
                })}
              </View>
              <View style={styles.trafficBox}>
                <Text style={styles.trafficTitle}>🚗 Real-time Traffic</Text>
                {traffic.map((road) => {
                  const status = getTrafficStatus(road);
                  return (
                    <View key={road.id} style={[styles.trafficItem, { borderLeftColor: status.color, borderLeftWidth: 4 }]}>
                      <View style={styles.trafficHeader}>
                        <Text style={styles.trafficRoadName}>{status.icon} {road.roadName}</Text>
                        <Text style={[styles.trafficLabel, { backgroundColor: status.color }]}>
                          {status.label}
                        </Text>
                      </View>
                      <View style={styles.trafficDetails}>
                        <Text style={styles.trafficDetail}>Speed: {road.averageSpeed} km/h (Normal: {road.normalSpeed})</Text>
                        <Text style={styles.trafficDetail}>Vehicles: {road.vehicles}</Text>
                        {status.delayMinutes > 0 && (
                          <Text style={[styles.trafficDetail, { color: status.color, fontWeight: '600' }]}>
                            Est. Delay: +{status.delayMinutes} mins
                          </Text>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
              {activeRoadBlocks.length > 0 && (
                <View style={styles.roadBlockAlert}>
                  <Text style={styles.roadBlockTitle}>🚨 ROAD BLOCKS ACTIVE</Text>
                  <Text style={styles.roadBlockText}>Extreme rainfall detected (80-100+ mm/2h)</Text>
                  {activeRoadBlocks.map((block) => (
                    <Text key={block.id} style={styles.roadBlockItem}>
                      • {block.name}: {block.reason}
                    </Text>
                  ))}
                  <Text style={styles.roadBlockWarning}>DO NOT USE BLOCKED ROUTES. Seek shelter immediately.</Text>
                </View>
              )}
              {selectedRoute ? (
                <View style={styles.routeBox}>
                  <Text style={styles.routeTitle}>🚗 Selected Safe Route</Text>
                  <View style={styles.routeHeader}>
                    <Text style={styles.routeName}>{selectedRoute.name}</Text>
                    {(() => {
                      const trafficStatus = getRouteTrafficStatus(selectedRoute, traffic);
                      const eta = calculateRouteETA(selectedRoute, traffic);
                      return (
                        <View style={styles.routeStatus}>
                          <Text style={[styles.routeTrafficIcon, { color: trafficStatus.color }]}>
                            {trafficStatus.icon}
                          </Text>
                          <Text style={[styles.routeTrafficLabel, { backgroundColor: trafficStatus.color }]}>
                            {trafficStatus.status.toUpperCase()}
                          </Text>
                        </View>
                      );
                    })()}
                  </View>
                  <Text style={styles.routeDescription}>{selectedRoute.description}</Text>
                  
                  <View style={styles.routeMetrics}>
                    <View style={styles.routeMetric}>
                      <Text style={styles.routeMetricLabel}>Distance</Text>
                      <Text style={styles.routeMetricValue}>{selectedRoute.distanceKm} km</Text>
                    </View>
                    <View style={styles.routeMetric}>
                      <Text style={styles.routeMetricLabel}>ETA</Text>
                      {(() => {
                        const eta = calculateRouteETA(selectedRoute, traffic);
                        return (
                          <Text style={[styles.routeMetricValue, eta.isDelayed && { color: '#f59e0b' }]}>
                            {eta.totalTime} min {eta.isDelayed && `(+${eta.delay})`}
                          </Text>
                        );
                      })()}
                    </View>
                    <View style={styles.routeMetric}>
                      <Text style={styles.routeMetricLabel}>Safety</Text>
                      <Text style={[styles.routeMetricValue, { color: selectedRoute.safetyScore > 85 ? '#10b981' : selectedRoute.safetyScore > 75 ? '#f59e0b' : '#dc2626' }]}>
                        {selectedRoute.safetyScore}/100
                      </Text>
                    </View>
                  </View>
                </View>
              ) : null}

              <View style={styles.routeAlternativesBox}>
                <TouchableOpacity 
                  style={styles.routeAlternativesHeader}
                  onPress={() => setShowRouteAlternatives(!showRouteAlternatives)}
                >
                  <Text style={styles.routeAlternativesTitle}>
                    🛣️ Route Alternatives {showRouteAlternatives ? '▼' : '▶'}
                  </Text>
                </TouchableOpacity>
                
                {showRouteAlternatives && (
                  <View style={styles.routeAlternativesList}>
                    {safeRoutes.map((route) => {
                      const trafficStatus = getRouteTrafficStatus(route, traffic);
                      const eta = calculateRouteETA(route, traffic);
                      const isSelected = selectedRoute?.id === route.id;
                      
                      return (
                        <TouchableOpacity
                          key={route.id}
                          style={[styles.routeAlternativeItem, isSelected && styles.routeAlternativeSelected]}
                          onPress={() => setSelectedRoute(route)}
                        >
                          <View style={styles.routeAlternativeHeader}>
                            <Text style={[styles.routeAlternativeName, isSelected && { fontWeight: '700' }]}>
                              {route.name}
                            </Text>
                            <View style={styles.routeAlternativeBadges}>
                              <Text style={[styles.routeAlternativeTraffic, { backgroundColor: trafficStatus.color }]}>
                                {trafficStatus.icon}
                              </Text>
                              <Text style={[styles.routeAlternativeSafety, { 
                                backgroundColor: route.safetyScore > 85 ? '#10b981' : route.safetyScore > 75 ? '#f59e0b' : '#dc2626'
                              }]}>
                                {route.safetyScore}
                              </Text>
                            </View>
                          </View>
                          
                          <View style={styles.routeAlternativeMetrics}>
                            <Text style={styles.routeAlternativeMetric}>
                              📏 {route.distanceKm} km
                            </Text>
                            <Text style={[styles.routeAlternativeMetric, eta.isDelayed && { color: '#f59e0b' }]}>
                              ⏱️ {eta.totalTime} min {eta.isDelayed && `(+${eta.delay})`}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <View style={styles.legendRow}>
                <View style={[styles.legendItem, { backgroundColor: '#fee2e2' }]}>
                  <Text style={styles.legendLabel}>High flood risk</Text>
                </View>
                <View style={[styles.legendItem, { backgroundColor: '#fef3c7' }]}>
                  <Text style={styles.legendLabel}>Medium flood risk</Text>
                </View>
                <View style={[styles.legendItem, { backgroundColor: '#dbeafe' }]}>
                  <Text style={styles.legendLabel}>Safe route</Text>
                </View>
              </View>

              <View style={styles.buttonRow}>
                <TouchableOpacity style={styles.primaryButton} onPress={loadAppData}>
                  <Text style={styles.buttonText}>Refresh data</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.secondaryButton} onPress={handleSuggestRoute}>
                  <Text style={styles.buttonText}>Compare Routes</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.note}>
                Tap the button above to refresh weather and see the best route away from flood zones.
              </Text>
            </>
          )}
          {!loading && !weather && (
            <Text style={styles.note}>Set your OpenWeatherMap API key in App.js to fetch live weather.</Text>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  map: {
    flex: 1,
  },
  panel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: '45%',
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 10,
  },
  panelContent: {
    paddingBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 10,
  },
  emergencyContactsBox: {
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: '#fecaca',
  },
  emergencyContactsHeader: {
    paddingVertical: 8,
  },
  emergencyContactsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#dc2626',
  },
  emergencyContactsList: {
    marginTop: 8,
  },
  emergencyContactItem: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#fecaca',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emergencyContactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  emergencyContactIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  emergencyContactDetails: {
    flex: 1,
  },
  emergencyContactName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 2,
  },
  emergencyContactNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: '#dc2626',
    marginBottom: 2,
  },
  emergencyContactDescription: {
    fontSize: 12,
    color: '#6b7280',
    lineHeight: 16,
  },
  callButton: {
    fontSize: 20,
    color: '#dc2626',
    fontWeight: '700',
  },
  viewAllContactsButton: {
    backgroundColor: '#dc2626',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  viewAllContactsText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  status: {
    fontSize: 16,
    marginBottom: 10,
    color: '#1b2432',
  },
  weatherBox: {
    backgroundColor: '#eef2ff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  weatherTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
    color: '#1e3a8a',
  },
  errorText: {
    color: '#b91c1c',
    marginBottom: 10,
  },
  summaryBox: {
    backgroundColor: '#e0f2fe',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderColor: '#bfdbfe',
    borderWidth: 1,
  },
  summaryText: {
    color: '#1e3a8a',
    fontSize: 14,
  },
  routeBox: {
    backgroundColor: '#eef6ff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#c7d2fe',
  },
  routeTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
    color: '#1e40af',
  },
  routeName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1d4ed8',
    marginBottom: 4,
  },
  routeDescription: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
    marginBottom: 12,
  },
  routeMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 12,
  },
  routeMetric: {
    alignItems: 'center',
    flex: 1,
  },
  routeMetricLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
    marginBottom: 4,
  },
  routeMetricValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  routeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  routeStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  routeTrafficIcon: {
    fontSize: 16,
  },
  routeTrafficLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#fff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  legendItem: {
    flex: 1,
    borderRadius: 10,
    padding: 10,
    marginRight: 8,
  },
  legendLabel: {
    color: '#1f2937',
    fontSize: 12,
    fontWeight: '600',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: '#1e3a8a',
    paddingVertical: 12,
    borderRadius: 12,
    marginRight: 8,
    alignItems: 'center',
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#0b79d0',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
  },
  note: {
    color: '#374151',
    fontSize: 13,
    lineHeight: 18,
  },
  roadBlockAlert: {
    backgroundColor: '#7f1d1d',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: '#991b1b',
  },
  roadBlockTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fee2e2',
    marginBottom: 6,
  },
  roadBlockText: {
    fontSize: 13,
    color: '#fecaca',
    marginBottom: 8,
    fontWeight: '600',
  },
  roadBlockItem: {
    fontSize: 12,
    color: '#fee2e2',
    marginBottom: 4,
    fontWeight: '500',
  },
  roadBlockWarning: {
    fontSize: 13,
    color: '#fef2f2',
    marginTop: 8,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  waterLevelBox: {
    backgroundColor: '#e0f2fe',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#7dd3fc',
  },
  waterLevelTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0369a1',
    marginBottom: 10,
  },
  waterLevelItem: {
    marginBottom: 12,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 10,
  },
  waterLevelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  waterLevelStationName: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  waterLevelStatus: {
    fontSize: 10,
    fontWeight: '800',
    color: '#fff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginLeft: 8,
  },
  waterLevelBar: {
    height: 8,
    backgroundColor: '#cbd5e1',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 6,
  },
  waterLevelFill: {
    height: '100%',
  },
  waterLevelValue: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },
  trafficBox: {
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#86efac',
  },
  trafficTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#166534',
    marginBottom: 10,
  },
  trafficItem: {
    marginBottom: 10,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 10,
  },
  trafficHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  trafficRoadName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
  },
  trafficLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#fff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginLeft: 8,
  },
  trafficDetails: {
    paddingLeft: 4,
  },
  trafficDetail: {
    fontSize: 11,
    color: '#475569',
    marginBottom: 4,
  },
  routeAlternativesBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  routeAlternativesHeader: {
    paddingVertical: 8,
  },
  routeAlternativesTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#334155',
  },
  routeAlternativesList: {
    marginTop: 8,
  },
  routeAlternativeItem: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  routeAlternativeSelected: {
    borderColor: '#3b82f6',
    backgroundColor: '#eff6ff',
  },
  routeAlternativeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  routeAlternativeName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
  },
  routeAlternativeBadges: {
    flexDirection: 'row',
    gap: 6,
  },
  routeAlternativeTraffic: {
    fontSize: 12,
    color: '#fff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontWeight: '700',
  },
  routeAlternativeSafety: {
    fontSize: 12,
    color: '#fff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontWeight: '700',
  },
  routeAlternativeMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  routeAlternativeMetric: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
});
