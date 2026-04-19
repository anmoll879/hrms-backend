//src/Utils/getLocation.js
const axios = require("axios");

async function getLocationFromIP(ip) {
  try {
    const { data } = await axios.get(`http://ip-api.com/json/${ip}`);
    return {
      city: data.city,
      region: data.regionName,
      country: data.country,
      lat: data.lat,
      lon: data.lon,
      zip: data.zip,
    };
  } catch (err) {
    return null;
  }
}

module.exports = getLocationFromIP;
