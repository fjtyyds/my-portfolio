// ===== 天气查询小工具 =====
// 数据来源：Open-Meteo 免费公开 API（无需密钥，浏览器可直接跨域调用）
// 流程：城市名或定位 -> 经纬度 -> 实时天气 + 未来 7 天预报

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const REVERSE_GEOCODE_URL = "https://api.bigdatacloud.net/data/reverse-geocode-client";
const LAST_CITY_KEY = "jiujian_last_city";

// WMO 天气代码 -> 中文描述 + 图标
const WEATHER_CODES = {
  0: { text: "晴", icon: "☀️" },
  1: { text: "基本晴朗", icon: "🌤️" },
  2: { text: "局部多云", icon: "⛅" },
  3: { text: "阴天", icon: "☁️" },
  45: { text: "雾", icon: "🌫️" },
  48: { text: "雾凇", icon: "🌫️" },
  51: { text: "毛毛雨", icon: "🌦️" },
  53: { text: "小雨", icon: "🌦️" },
  55: { text: "雨", icon: "🌧️" },
  56: { text: "冻毛毛雨", icon: "🌧️" },
  57: { text: "冻雨", icon: "🌧️" },
  61: { text: "小雨", icon: "🌧️" },
  63: { text: "中雨", icon: "🌧️" },
  65: { text: "大雨", icon: "🌧️" },
  66: { text: "冻雨", icon: "🌧️" },
  67: { text: "强冻雨", icon: "🌧️" },
  71: { text: "小雪", icon: "❄️" },
  73: { text: "中雪", icon: "❄️" },
  75: { text: "大雪", icon: "❄️" },
  77: { text: "雪粒", icon: "❄️" },
  80: { text: "阵雨", icon: "🌦️" },
  81: { text: "强阵雨", icon: "🌧️" },
  82: { text: "暴雨", icon: "🌧️" },
  85: { text: "阵雪", icon: "❄️" },
  86: { text: "强阵雪", icon: "❄️" },
  95: { text: "雷阵雨", icon: "⛈️" },
  96: { text: "雷阵雨伴冰雹", icon: "⛈️" },
  99: { text: "强雷暴伴冰雹", icon: "⛈️" },
};

// 获取页面元素
const weatherForm = document.getElementById("weather-form");
const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const locateBtn = document.getElementById("locate-btn");
const loadingEl = document.getElementById("weather-loading");
const errorEl = document.getElementById("weather-error");
const resultEl = document.getElementById("weather-result");

function getWeatherInfo(code) {
  return WEATHER_CODES[code] || { text: "未知", icon: "🌡️" };
}

// 常见的行政区后缀：搜“北京市”查不到时，去掉后缀再试一次
const ADMIN_SUFFIXES = ["省", "市", "区", "县", "自治州", "自治县", "地区", "盟", "特别行政区"];

function cleanCityName(name) {
  for (const suffix of ADMIN_SUFFIXES) {
    if (name.length > suffix.length && name.endsWith(suffix)) {
      return name.slice(0, -suffix.length);
    }
  }
  return name;
}

function isChinese(text) {
  return /[\u4e00-\u9fff]/.test(text);
}

async function geocode(name) {
  const params = new URLSearchParams({
    name: name,
    count: 5,
    language: "zh",
    format: "json",
  });
  const res = await fetch(`${GEOCODING_URL}?${params.toString()}`);
  if (!res.ok) throw new Error("network");
  return res.json();
}

// 1. 地理编码：把城市名转成经纬度
async function searchCity(name) {
  const allResults = [];

  // 先用完整名称查询
  const data = await geocode(name);
  if (data.results && data.results.length > 0) allResults.push(...data.results);

  // 查不到时去掉“市/区/县/省”等后缀再查一次
  const cleaned = cleanCityName(name);
  if (cleaned !== name) {
    const data2 = await geocode(cleaned);
    if (data2.results && data2.results.length > 0) allResults.push(...data2.results);
  }

  if (allResults.length === 0) throw new Error("notfound");

  // 中文输入时优先选择中国的城市，避免匹配到同名外国地点
  if (isChinese(name)) {
    const chinaResult = allResults.find((result) => result.country === "中国");
    if (chinaResult) return chinaResult;
  }

  return allResults[0];
}

// 2. 查询天气：用经纬度获取实时天气 + 未来 7 天预报
async function fetchWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    timezone: "auto",
    forecast_days: 7,
  });
  const res = await fetch(`${FORECAST_URL}?${params.toString()}`);
  if (!res.ok) throw new Error("network");
  return res.json();
}

// 3. 渲染实时天气
function renderCurrent(location, data) {
  const current = data.current;
  const info = getWeatherInfo(current.weather_code);

  document.getElementById("city-name").textContent =
    location.name + (location.country ? ` · ${location.country}` : "");

  // 用 API 返回的时区格式化当地当前时间
  const timeFmt = new Intl.DateTimeFormat("zh-CN", {
    timeZone: data.timezone,
    month: "long",
    day: "numeric",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  document.getElementById("current-time").textContent = timeFmt.format(new Date());

  document.getElementById("current-desc").textContent = info.text;
  document.getElementById("temp-icon").textContent = info.icon;
  document.getElementById("temp-value").textContent = `${Math.round(current.temperature_2m)}°C`;
  document.getElementById("feels-like").textContent = `${Math.round(current.apparent_temperature)}°C`;
  document.getElementById("humidity").textContent = `${current.relative_humidity_2m}%`;
  document.getElementById("wind-speed").textContent = `${Math.round(current.wind_speed_10m)} km/h`;
}

// 4. 渲染未来 7 天预报
function renderForecast(data) {
  const list = document.getElementById("forecast-list");
  list.innerHTML = "";

  const daily = data.daily;
  for (let i = 0; i < daily.time.length; i++) {
    const info = getWeatherInfo(daily.weather_code[i]);
    const max = Math.round(daily.temperature_2m_max[i]);
    const min = Math.round(daily.temperature_2m_min[i]);
    const rainProb = daily.precipitation_probability_max[i];

    const card = document.createElement("div");
    card.className = "forecast-card";
    card.innerHTML = `
      <div class="forecast-day">${formatDayLabel(daily.time[i], i)}</div>
      <div class="forecast-date">${formatShortDate(daily.time[i])}</div>
      <span class="forecast-icon">${info.icon}</span>
      <div class="forecast-desc">${info.text}</div>
      <div class="forecast-temp">
        <span class="forecast-max">${max}°</span>
        <span class="forecast-min">${min}°</span>
      </div>
      ${rainProb != null && rainProb > 0 ? `<div class="forecast-rain">降水 ${rainProb}%</div>` : ""}
    `;
    list.appendChild(card);
  }
}

// 5. 星期标签：今天 / 明天 / 周X
function formatDayLabel(dateStr, index) {
  if (index === 0) return "今天";
  if (index === 1) return "明天";
  const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  const date = new Date(dateStr + "T00:00:00");
  return weekdays[date.getDay()];
}

// 6. 短日期：2026-08-07 -> 8/7
function formatShortDate(dateStr) {
  const parts = dateStr.split("-");
  return `${Number(parts[1])}/${Number(parts[2])}`;
}

// 7. 加载状态（搜索和定位共用）
function setLoading(loading) {
  loadingEl.hidden = !loading;
  searchBtn.disabled = loading;
  searchBtn.textContent = loading ? "查询中…" : "查询";
  locateBtn.disabled = loading;
  locateBtn.textContent = loading ? "定位中…" : "📍 使用定位";
}

// 8. 错误提示
function showError(message) {
  errorEl.textContent = message;
  errorEl.hidden = false;
}

function hideError() {
  errorEl.hidden = true;
}

// 9. 完整查询流程
async function queryWeather(name) {
  setLoading(true);
  hideError();
  resultEl.hidden = true;

  try {
    const location = await searchCity(name);
    const data = await fetchWeather(location.latitude, location.longitude);
    renderCurrent(location, data);
    renderForecast(data);
    resultEl.hidden = false;
    localStorage.setItem(LAST_CITY_KEY, name);
  } catch (err) {
    const message =
      err.message === "notfound"
        ? `未找到城市“${name}”，请检查名称后重试`
        : "查询失败，请检查网络连接后重试";
    showError(message);
  } finally {
    setLoading(false);
  }
}

// 10. 表单提交：查询城市天气
weatherForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = cityInput.value.trim();
  if (name === "") return;
  queryWeather(name);
});

// 11. 反查城市名：把定位得到的经纬度转成城市名
async function reverseGeocode(lat, lon) {
  try {
    const params = new URLSearchParams({
      latitude: lat,
      longitude: lon,
      localityLanguage: "zh",
    });
    const res = await fetch(`${REVERSE_GEOCODE_URL}?${params.toString()}`);
    if (!res.ok) throw new Error("reverse failed");
    const data = await res.json();
    const name = data.city || data.locality || data.principalSubdivision || "我的位置";
    return { name: name, country: data.countryName || "" };
  } catch {
    // 反查失败不影响看天气，直接显示“我的位置”
    return { name: "我的位置", country: "" };
  }
}

// 12. 使用浏览器定位，直接显示当前位置天气
function useMyLocation() {
  if (!navigator.geolocation) {
    showError("当前浏览器不支持定位，请手动输入城市名称");
    return;
  }

  setLoading(true);
  hideError();
  resultEl.hidden = true;

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const { latitude, longitude } = position.coords;
      try {
        const location = await reverseGeocode(latitude, longitude);
        const data = await fetchWeather(latitude, longitude);
        renderCurrent(location, data);
        renderForecast(data);
        resultEl.hidden = false;
        cityInput.value = location.name;
        localStorage.setItem(LAST_CITY_KEY, location.name);
      } catch {
        showError("查询失败，请检查网络连接后重试");
      } finally {
        setLoading(false);
      }
    },
    (error) => {
      setLoading(false);
      let message = "定位失败，请手动输入城市名称";
      if (error.code === error.PERMISSION_DENIED) {
        message = "定位权限被拒绝，请在浏览器设置中允许位置权限，或手动输入城市";
      } else if (error.code === error.TIMEOUT) {
        message = "定位超时，请重试或手动输入城市";
      }
      showError(message);
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
  );
}

// 13. 定位按钮
locateBtn.addEventListener("click", useMyLocation);

// 14. 打开页面时，自动查询上次搜索过的城市
const lastCity = localStorage.getItem(LAST_CITY_KEY);
if (lastCity) {
  cityInput.value = lastCity;
  queryWeather(lastCity);
}
