import axios from 'axios';

const MODERATE_RAIN_THRESHOLD = 0.35;
const HEAVY_RAIN_THRESHOLD = 0.65;
const EXTREME_RAINFALL_THRESHOLD = 0.85; // 80-100 mm per 2 hours equivalent
const STORM_KEYWORDS = ['thunderstorm', 'tornado', 'squall', 'hail'];

function hasRainOrStorm(item) {
  const main = item.weather[0].main.toLowerCase();
  const desc = item.weather[0].description.toLowerCase();
  return (
    main.includes('rain') ||
    desc.includes('rain') ||
    STORM_KEYWORDS.some((keyword) => main.includes(keyword) || desc.includes(keyword))
  );
}

export async function fetchWeatherForecast(latitude, longitude, apiKey) {
  if (!apiKey || apiKey === 'YOUR_OPENWEATHER_API_KEY') {
    throw new Error('OpenWeatherMap API key is required. Replace the placeholder in App.js.');
  }

  const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&units=metric&appid=${apiKey}`;
  const response = await axios.get(url);
  const forecast = response.data;

  const list = forecast.list;
  const firstEntry = list[0];
  const next12h = list.slice(0, 4);
  const next24h = list.slice(0, 8);

  const rainChance = firstEntry.pop ?? 0;
  const maxPop12h = Math.max(...next12h.map((item) => item.pop ?? 0));
  const averagePop12h = next12h.reduce((sum, item) => sum + (item.pop ?? 0), 0) / next12h.length;
  const heavyRainNext12h = next12h.some((item) => (item.pop ?? 0) >= HEAVY_RAIN_THRESHOLD || hasRainOrStorm(item));
  const extremeRainfallNext2h = next12h.slice(0, 2).some((item) => (item.pop ?? 0) >= EXTREME_RAINFALL_THRESHOLD);
  const moderateRainNext12h = next12h.some((item) => (item.pop ?? 0) >= MODERATE_RAIN_THRESHOLD);
  const stormNext12h = next12h.some((item) => STORM_KEYWORDS.some((keyword) => item.weather[0].main.toLowerCase().includes(keyword) || item.weather[0].description.toLowerCase().includes(keyword)));
  const rainHoursNext24h = next24h.filter((item) => (item.pop ?? 0) >= MODERATE_RAIN_THRESHOLD || hasRainOrStorm(item)).length;
  const floodAlertLevel = stormNext12h || heavyRainNext12h ? 'high' : moderateRainNext12h ? 'medium' : 'low';
  const rainSummary = stormNext12h
    ? 'Severe weather may arrive soon, including thunderstorms or heavy rain.'
    : heavyRainNext12h
    ? 'Heavy rain is likely in the next 12 hours.'
    : moderateRainNext12h
    ? 'Moderate rain is possible in the next 12 hours.'
    : 'The next 12 hours are mostly dry.';

  return {
    city: forecast.city.name,
    currentTemp: firstEntry.main.temp,
    condition: firstEntry.weather[0].main,
    description: firstEntry.weather[0].description,
    humidity: firstEntry.main.humidity,
    rainChance,
    maxPop12h,
    averagePop12h,
    heavyRainNext12h,
    extremeRainfallNext2h,
    moderateRainNext12h,
    stormNext12h,
    rainHoursNext24h,
    floodAlertLevel,
    rainSummary,
    forecast: list.slice(0, 5).map((item) => ({
      timestamp: item.dt,
      temp: item.main.temp,
      rainChance: item.pop,
      description: item.weather[0].description,
    })),
  };
}
