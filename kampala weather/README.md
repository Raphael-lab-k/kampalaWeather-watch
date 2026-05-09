# Kampala Flood Watch

A React Native / Expo mobile app to show flood-prone areas in Kampala and fetch live weather forecasts.

## Features

- Map view with sample flood zones in Kampala
- Live location support (if permission granted)
- Weather forecast using OpenWeatherMap
- Flood alert message based on rain forecast
- Refresh button and API key help

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Install Expo CLI globally if you do not already have it:
   ```bash
   npm install --global expo-cli
   ```

3. Set your OpenWeatherMap API key in `App.js`:
   ```js
   const OPEN_WEATHER_API_KEY = 'YOUR_OPENWEATHER_API_KEY';
   ```

4. Start the app:
   ```bash
   npm start
   ```

5. Open on your device with Expo Go or run on an emulator.

## Notes

- If location permission is denied, the app shows central Kampala by default.
- Flood zones are sample polygon areas; they can be updated in `src/floodData.js`.
- Live weather requires an OpenWeatherMap API key: https://openweathermap.org/api
