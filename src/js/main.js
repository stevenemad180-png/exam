
const TICKETMASTER_KEY = "VwECw2OiAzxVzIqnwmKJUG41FbeXJk1y"; 
const EXCHANGE_KEY = "805842951e5953ad31497176";
// ================================
// HELPERS (SIMPLE)
// ================================
function $(id) {
  return document.getElementById(id);
}
function setHTML(id, html) {
  const el = $(id);
  if (el) el.innerHTML = html;
}
function getVal(id) {
  const el = $(id);
  return el ? el.value : "";
}

// ================================
// ROUTING (HASH) - VERY SIMPLE
// ================================
const views = document.querySelectorAll(".view");
const navItems = document.querySelectorAll(".sidebar .nav-item");

const pageTitle = $("page-title");
const pageSubtitle = $("page-subtitle");

const viewMeta = {
  dashboard: {
    title: "Dashboard",
    subtitle: "Welcome back! Ready to plan your next adventure?",
  },
  holidays: {
    title: "Holidays",
    subtitle: "Browse public holidays and plan your trips around them",
  },
  events: {
    title: "Events",
    subtitle: "Discover concerts, sports, theatre and more",
  },
  weather: {
    title: "Weather",
    subtitle: "Check 7-day weather forecasts for your destination",
  },
  "long-weekends": {
    title: "Long Weekends",
    subtitle: "Find holidays near weekends - perfect for planning mini-trips!",
  },
  currency: {
    title: "Currency",
    subtitle: "Convert between currencies with live exchange rates",
  },
  "sun-times": {
    title: "Sun Times",
    subtitle: "Plan your activities around sunrise and sunset",
  },
  "my-plans": {
    title: "My Plans",
    subtitle: "Your saved holidays, events, and trip ideas all in one place",
  },
};

function showViewByKey(viewKey) {
  // show view
  for (let i = 0; i < views.length; i++) {
    views[i].classList.remove("active");
  }
  const target = $(`${viewKey}-view`);
  if (target) target.classList.add("active");

  // active sidebar
  for (let i = 0; i < navItems.length; i++) {
    navItems[i].classList.remove("active");
  }
  const nav = document.querySelector(
    `.sidebar .nav-item[data-view="${viewKey}"]`,
  );
  if (nav) nav.classList.add("active");

  // header text
  const meta = viewMeta[viewKey] || viewMeta.dashboard;
  if (pageTitle) pageTitle.textContent = meta.title;
  if (pageSubtitle) pageSubtitle.textContent = meta.subtitle;
}

async function renderRoute() {
  const viewKey = location.hash.replace("#", "") || "dashboard";
  showViewByKey(viewKey);

  if (viewKey === "holidays") await loadHolidaysFromLastSelection();
  if (viewKey === "events") await loadEventsFromLastSelection();
  if (viewKey === "weather") await loadWeatherFromLastSelection();
  if (viewKey === "long-weekends") await loadLongWeekendsFromLastSelection();
  if (viewKey === "currency") await initCurrencyView();
  if (viewKey === "sun-times") await loadSunTimesFromLastSelection();
  if (viewKey === "my-plans") renderPlans();
}

for (let i = 0; i < navItems.length; i++) {
  navItems[i].addEventListener("click", function (e) {
    e.preventDefault();
    location.hash = navItems[i].dataset.view;
  });
}
window.addEventListener("hashchange", renderRoute);

// ================================
// GLOBAL DOM
// ================================
const globalCountry = $("global-country");
const globalCity = $("global-city");
const globalYear = $("global-year");
const exploreBtn = $("global-search-btn");

const dashboardSection = $("dashboard-country-info-section");
const selectedDestination = $("selected-destination");
const selectedFlag = $("selected-country-flag");
const selectedCountryName = $("selected-country-name");
const selectedCityName = $("selected-city-name");
const clearBtn = $("clear-selection-btn");

// plans UI
const plansBadge = $("plans-count");
const statSaved = $("stat-saved");

// ================================
// GLOBAL STATE
// ================================
let selectedCountryData = null;

// hide selected destination start
if (selectedDestination) selectedDestination.style.display = "none";

// ================================
// LOAD COUNTRIES (Nager)
// ================================
async function getCountries() {
  if (globalCountry)
    globalCountry.innerHTML = `<option value="">Loading...</option>`;

  const res = await fetch("https://date.nager.at/api/v3/AvailableCountries");
  if (!res.ok) {
    if (globalCountry)
      globalCountry.innerHTML = `<option value="">Error loading countries</option>`;
    return;
  }

  const data = await res.json();

  let cartona = `<option value="" selected>Select Country</option>`;
  for (let i = 0; i < data.length; i++) {
    cartona += `<option value="${data[i].countryCode}"> ${data[i].name}</option>`;
  }

  if (globalCountry) globalCountry.innerHTML = cartona;

  if (globalCity)
    globalCity.innerHTML = `<option value="" selected>Select City</option>`;
}

getCountries();

// ================================
// COUNTRY CHANGE -> RestCountries
// ================================
if (globalCountry) {
  globalCountry.addEventListener("change", async function () {
    const countryCode = globalCountry.value;

    selectedCountryData = null;
    if (dashboardSection) dashboardSection.innerHTML = "";

    if (!countryCode) {
      if (globalCity)
        globalCity.innerHTML = `<option value="" selected>Select City</option>`;
      if (selectedDestination) selectedDestination.style.display = "none";
      return;
    }

    const res = await fetch(
      `https://restcountries.com/v3.1/alpha/${countryCode}`,
    );
    if (!res.ok) {
      if (globalCity)
        globalCity.innerHTML = `<option value="" selected>Select City</option>`;
      if (selectedDestination) selectedDestination.style.display = "none";
      return;
    }

    const data = await res.json();
    const country = data[0];
    selectedCountryData = country;

    // city = capital
    const capital =
      country && country.capital && country.capital[0]
        ? country.capital[0]
        : "N/A";
    if (globalCity)
      globalCity.innerHTML = `<option value="${capital}" selected>${capital}</option>`;

    // update selected destination
    if (selectedDestination) selectedDestination.style.display = "flex";
    if (selectedFlag) {
      selectedFlag.src =
        (country.flags && (country.flags.png || country.flags.svg)) || "";
      selectedFlag.alt = (country.name && country.name.common) || "Country";
    }
    if (selectedCountryName)
      selectedCountryName.textContent =
        (country.name && country.name.common) || "N/A";
    if (selectedCityName) selectedCityName.textContent = `• ${capital}`;
  });
}

// ================================
// EXPLORE (Dashboard render only)
// ================================
if (exploreBtn) {
  exploreBtn.addEventListener("click", function () {
    if (!selectedCountryData) return;
    renderDashboardCountry(selectedCountryData);
  });
}

// ================================
// CLEAR SELECTION
// ================================
if (clearBtn) {
  clearBtn.addEventListener("click", function () {
    if (globalCountry) globalCountry.value = "";
    if (globalCity)
      globalCity.innerHTML = `<option value="" selected>Select City</option>`;
    if (dashboardSection) dashboardSection.innerHTML = "";
    if (selectedDestination) selectedDestination.style.display = "none";
    selectedCountryData = null;
  });
}

// ================================
// DASHBOARD RENDER
// ================================
function renderDashboardCountry(country) {
  let cartona = `
    <div class="section-header">
      <h2><i class="fa-solid fa-flag"></i> Country Information</h2>
    </div>

    <div id="dashboard-country-info" class="dashboard-country-info">
      <div class="dashboard-country-header">
        <img
          src="${(country.flags && (country.flags.png || country.flags.svg)) || ""}"
          alt="${(country.name && country.name.common) || "Country"}"
          class="dashboard-country-flag"
        />
        <div class="dashboard-country-title">
          <h3>${(country.name && country.name.common) || "N/A"}</h3>
          <p class="official-name">${(country.name && country.name.official) || "N/A"}</p>
          <span class="region">
            <i class="fa-solid fa-location-dot"></i>
            ${country.region || "N/A"}${country.subregion ? " • " + country.subregion : ""}
          </span>
        </div>
      </div>

      <div class="dashboard-country-grid">
        <div class="dashboard-country-detail">
          <i class="fa-solid fa-building-columns"></i>
          <span class="label">Capital</span>
          <span class="value">${(country.capital && country.capital[0]) || "N/A"}</span>
        </div>

        <div class="dashboard-country-detail">
          <i class="fa-solid fa-users"></i>
          <span class="label">Population</span>
          <span class="value">${country.population || "N/A"}</span>
        </div>

        <div class="dashboard-country-detail">
          <i class="fa-solid fa-ruler-combined"></i>
          <span class="label">Area</span>
          <span class="value">${country.area || "N/A"} km²</span>
        </div>

        <div class="dashboard-country-detail">
          <i class="fa-solid fa-globe"></i>
          <span class="label">Continent</span>
          <span class="value">${(country.continents && country.continents[0]) || "N/A"}</span>
        </div>

        <div class="dashboard-country-detail">
          <i class="fa-solid fa-location-crosshairs"></i>
          <span class="label">Capital Lat/Lon</span>
          <span class="value">${
            country.capitalInfo && country.capitalInfo.latlng
              ? country.capitalInfo.latlng[0] +
                ", " +
                country.capitalInfo.latlng[1]
              : "N/A"
          }</span>
        </div>

        <div class="dashboard-country-detail">
          <i class="fa-solid fa-clock"></i>
          <span class="label">Timezone</span>
          <span class="value">${(country.timezones && country.timezones[0]) || "N/A"}</span>
        </div>
      </div>
    </div>
  `;

  if (dashboardSection) dashboardSection.innerHTML = cartona;
}

// =========================================================
// VIEW 1: HOLIDAYS
// =========================================================
async function loadHolidaysFromLastSelection() {
  const countryCode = getVal("global-country");
  const year = getVal("global-year");

  if (!countryCode || !year) {
    setHTML(
      "holidays-content",
      `<p style="padding:12px;">Select country & year first.</p>`,
    );
    return;
  }

  const countryName =
    selectedCountryData &&
    selectedCountryData.name &&
    selectedCountryData.name.common
      ? selectedCountryData.name.common
      : countryCode;

  setHTML(
    "holidays-selection",
    `
      <div class="current-selection-badge">
        <img src="https://flagcdn.com/w40/${countryCode.toLowerCase()}.png" alt="${countryName}" class="selection-flag">
        <span>${countryName}</span>
        <span class="selection-year">${year}</span>
      </div>
    `,
  );

  setHTML("holidays-content", `<p style="padding:12px;">Loading...</p>`);

  const res = await fetch(
    `https://date.nager.at/api/v3/PublicHolidays/${year}/${countryCode}`,
  );
  if (!res.ok) {
    setHTML(
      "holidays-content",
      `<p style="padding:12px;">Error loading holidays.</p>`,
    );
    return;
  }

  const data = await res.json();

  let cartona = "";
  for (let i = 0; i < data.length; i++) {
    const h = data[i];
    const d = new Date(h.date);
    const day = d.getDate();
    const month = d.toLocaleString("en-US", { month: "short" });
    const weekDay = d.toLocaleString("en-US", { weekday: "long" });
    const type = h.types && h.types[0] ? h.types[0] : "Public";

    cartona += `
      <div class="holiday-card">
        <div class="holiday-card-header">
          <div class="holiday-date-box">
            <span class="day">${day}</span>
            <span class="month">${month}</span>
          </div>

          <button class="holiday-action-btn"
            data-save="1"
            data-kind="holiday"
            data-id="holiday_${countryCode}_${h.date}"
            data-title="${(h.name || "").replace(/"/g, "'")}"
            data-sub="${(h.localName || "").replace(/"/g, "'")}"
            data-date="${h.date}"
            data-country="${countryCode}">
            <i class="fa-regular fa-heart"></i>
          </button>
        </div>

        <h3>${h.name || "N/A"}</h3>
        <p class="holiday-name">${h.localName || "N/A"}</p>

        <div class="holiday-card-footer">
          <span class="holiday-day-badge">
            <i class="fa-regular fa-calendar"></i> ${weekDay}
          </span>
          <span class="holiday-type-badge">${type}</span>
        </div>
      </div>
    `;
  }

  setHTML(
    "holidays-content",
    cartona || `<p style="padding:12px;">No holidays found.</p>`,
  );
}

// =========================================================
// VIEW 2: EVENTS (Ticketmaster)
// =========================================================
async function loadEventsFromLastSelection() {
  const city = getVal("global-city");
  const countryCode = getVal("global-country");

  if (!city || !countryCode) {
    setHTML(
      "events-content",
      `<p style="padding:12px;">Select country & city first.</p>`,
    );
    return;
  }

  // لو مفيش key -> سيب الستاتيك اللي في HTML
  if (!TICKETMASTER_KEY) return;

  setHTML("events-content", `<p style="padding:12px;">Loading...</p>`);

  const url =
    `https://app.ticketmaster.com/discovery/v2/events.json?apikey=${TICKETMASTER_KEY}` +
    `&city=${encodeURIComponent(city)}&countryCode=${countryCode}&size=12`;

  const res = await fetch(url);
  if (!res.ok) {
    setHTML(
      "events-content",
      `<p style="padding:12px;">Error loading events.</p>`,
    );
    return;
  }

  const data = await res.json();
  const list =
    data && data._embedded && data._embedded.events
      ? data._embedded.events
      : [];

  let cartona = "";
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    const img = e.images && e.images[0] ? e.images[0].url : "";
    const name = e.name || "Event";
    const link = e.url || "#";
    const date = e.dates && e.dates.start ? e.dates.start.localDate || "" : "";
    const time = e.dates && e.dates.start ? e.dates.start.localTime || "" : "";
    const venue =
      e._embedded && e._embedded.venues && e._embedded.venues[0]
        ? e._embedded.venues[0].name
        : "";
    const cat =
      e.classifications && e.classifications[0] && e.classifications[0].segment
        ? e.classifications[0].segment.name
        : "Event";

    cartona += `
      <div class="event-card">
        <div class="event-card-image">
          <img src="${img}" alt="${name}">
          <span class="event-card-category">${cat}</span>

          <button class="event-card-save"
            data-save="1"
            data-kind="event"
            data-id="event_${e.id}"
            data-title="${(name || "").replace(/"/g, "'")}"
            data-sub="${(venue || "").replace(/"/g, "'")}"
            data-date="${date} ${time}"
            data-link="${link}">
            <i class="fa-regular fa-heart"></i>
          </button>
        </div>

        <div class="event-card-body">
          <h3>${name}</h3>
          <div class="event-card-info">
            <div><i class="fa-regular fa-calendar"></i>${date} ${time}</div>
            <div><i class="fa-solid fa-location-dot"></i>${venue}, ${city}</div>
          </div>
          <div class="event-card-footer">
            <button class="btn-event"
              data-save="1"
              data-kind="event"
              data-id="event_${e.id}"
              data-title="${(name || "").replace(/"/g, "'")}"
              data-sub="${(venue || "").replace(/"/g, "'")}"
              data-date="${date} ${time}"
              data-link="${link}">
              <i class="fa-regular fa-heart"></i> Save
            </button>

            <a href="${link}" target="_blank" class="btn-buy-ticket">
              <i class="fa-solid fa-ticket"></i> Buy Tickets
            </a>
          </div>
        </div>
      </div>
    `;
  }

  setHTML(
    "events-content",
    cartona || `<p style="padding:12px;">No events found.</p>`,
  );
}

// =========================================================
// VIEW 3: WEATHER (Open-Meteo)
// =========================================================
async function loadWeatherFromLastSelection() {
  if (!selectedCountryData) return;

  const city = getVal("global-city");

  // lat/lon from capitalInfo
  if (
    !selectedCountryData.capitalInfo ||
    !selectedCountryData.capitalInfo.latlng
  )
    return;

  const lat = selectedCountryData.capitalInfo.latlng[0];
  const lon = selectedCountryData.capitalInfo.latlng[1];

  setHTML("weather-content", `<p style="padding:12px;">Loading...</p>`);

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
    `&hourly=temperature_2m,weather_code` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min` +
    `&timezone=auto`;

  const res = await fetch(url);
  if (!res.ok) {
    setHTML(
      "weather-content",
      `<p style="padding:12px;">Error loading weather.</p>`,
    );
    return;
  }

  const data = await res.json();

  const cur = data.current || {};
  const daily = data.daily || {};
  const hour = data.hourly || {};

  // current
  const curTemp = cur.temperature_2m != null ? cur.temperature_2m : "N/A";
  const feels =
    cur.apparent_temperature != null ? cur.apparent_temperature : "N/A";
  const hum =
    cur.relative_humidity_2m != null ? cur.relative_humidity_2m : "N/A";
  const wind = cur.wind_speed_10m != null ? cur.wind_speed_10m : "N/A";

  // today max/min
  const max0 =
    daily.temperature_2m_max && daily.temperature_2m_max[0] != null
      ? daily.temperature_2m_max[0]
      : "N/A";
  const min0 =
    daily.temperature_2m_min && daily.temperature_2m_min[0] != null
      ? daily.temperature_2m_min[0]
      : "N/A";

  // hourly (first 8)
  let hourlyCartona = "";
  if (hour.time && hour.temperature_2m) {
    for (let i = 0; i < 8 && i < hour.time.length; i++) {
      hourlyCartona += `
        <div class="hourly-item">
          <span class="hourly-time">${hour.time[i]}</span>
          <div class="hourly-icon"><i class="fa-solid fa-cloud"></i></div>
          <span class="hourly-temp">${hour.temperature_2m[i]}°</span>
        </div>
      `;
    }
  }

  // daily 7 days
  let dailyCartona = "";
  if (daily.time && daily.temperature_2m_max && daily.temperature_2m_min) {
    for (let i = 0; i < 7 && i < daily.time.length; i++) {
      dailyCartona += `
        <div class="forecast-day">
          <div class="forecast-day-name">
            <span class="day-label">${daily.time[i]}</span>
          </div>
          <div class="forecast-icon"><i class="fa-solid fa-cloud"></i></div>
          <div class="forecast-temps">
            <span class="temp-max">${daily.temperature_2m_max[i]}°</span>
            <span class="temp-min">${daily.temperature_2m_min[i]}°</span>
          </div>
          <div class="forecast-precip"></div>
        </div>
      `;
    }
  }

  const cartona = `
    <div class="weather-layout">

      <div class="weather-hero-card weather-sunny">
        <div class="weather-location">
          <i class="fa-solid fa-location-dot"></i>
          <span>${city}</span>
        </div>

        <div class="weather-hero-main">
          <div class="weather-hero-left">
            <div class="weather-hero-icon"><i class="fa-solid fa-cloud-sun"></i></div>
            <div class="weather-hero-temp">
              <span class="temp-value">${curTemp}</span>
              <span class="temp-unit">°C</span>
            </div>
          </div>

          <div class="weather-hero-right">
            <div class="weather-condition">Weather</div>
            <div class="weather-feels">Feels like ${feels}°C</div>
            <div class="weather-high-low">
              <span class="high"><i class="fa-solid fa-arrow-up"></i> ${max0}°</span>
              <span class="low"><i class="fa-solid fa-arrow-down"></i> ${min0}°</span>
            </div>
          </div>
        </div>
      </div>

      <div class="weather-details-grid">
        <div class="weather-detail-card">
          <div class="detail-icon humidity"><i class="fa-solid fa-droplet"></i></div>
          <div class="detail-info">
            <span class="detail-label">Humidity</span>
            <span class="detail-value">${hum}%</span>
          </div>
        </div>

        <div class="weather-detail-card">
          <div class="detail-icon wind"><i class="fa-solid fa-wind"></i></div>
          <div class="detail-info">
            <span class="detail-label">Wind</span>
            <span class="detail-value">${wind} km/h</span>
          </div>
        </div>
      </div>

      <div class="weather-section">
        <h3 class="weather-section-title"><i class="fa-solid fa-clock"></i> Hourly Forecast</h3>
        <div class="hourly-scroll">${hourlyCartona}</div>
      </div>

      <div class="weather-section">
        <h3 class="weather-section-title"><i class="fa-solid fa-calendar-week"></i> 7-Day Forecast</h3>
        <div class="forecast-list">${dailyCartona}</div>
      </div>
    </div>
  `;

  setHTML("weather-content", cartona);
}

// =========================================================
// VIEW 4: LONG WEEKENDS (Nager)
// =========================================================
async function loadLongWeekendsFromLastSelection() {
  const countryCode = getVal("global-country");
  const year = getVal("global-year");

  if (!countryCode || !year) {
    setHTML(
      "lw-content",
      `<p style="padding:12px;">Select country & year first.</p>`,
    );
    return;
  }

  setHTML("lw-content", `<p style="padding:12px;">Loading...</p>`);

  const res = await fetch(
    `https://date.nager.at/api/v3/LongWeekend/${year}/${countryCode}`,
  );
  if (!res.ok) {
    setHTML(
      "lw-content",
      `<p style="padding:12px;">Error loading long weekends.</p>`,
    );
    return;
  }

  const data = await res.json();

  let cartona = "";
  for (let i = 0; i < data.length; i++) {
    const lw = data[i];
    cartona += `
      <div class="lw-card">
        <div class="lw-card-header">
          <span class="lw-badge"><i class="fa-solid fa-calendar-days"></i> ${lw.dayCount} Days</span>

          <button class="holiday-action-btn"
            data-save="1"
            data-kind="longweekend"
            data-id="lw_${countryCode}_${lw.startDate}_${lw.endDate}"
            data-title="Long Weekend"
            data-sub="${countryCode}"
            data-date="${lw.startDate} - ${lw.endDate}">
            <i class="fa-regular fa-heart"></i>
          </button>
        </div>

        <h3>Long Weekend</h3>
        <div class="lw-dates"><i class="fa-regular fa-calendar"></i> ${lw.startDate} - ${lw.endDate}</div>

        <div class="lw-info-box ${lw.needBridgeDay ? "warning" : "success"}">
          <i class="fa-solid fa-info-circle"></i>
          ${lw.needBridgeDay ? "Requires taking a bridge day off" : "No extra days off needed!"}
        </div>
      </div>
    `;
  }

  setHTML(
    "lw-content",
    cartona || `<p style="padding:12px;">No long weekends found.</p>`,
  );
}

// =========================================================
// VIEW 5: SUN TIMES (Sunrise-Sunset)
// =========================================================
async function loadSunTimesFromLastSelection() {
  if (!selectedCountryData) return;
  if (
    !selectedCountryData.capitalInfo ||
    !selectedCountryData.capitalInfo.latlng
  )
    return;

  const city = getVal("global-city");
  const lat = selectedCountryData.capitalInfo.latlng[0];
  const lon = selectedCountryData.capitalInfo.latlng[1];

  setHTML("sun-times-content", `<p style="padding:12px;">Loading...</p>`);

  const res = await fetch(
    `https://api.sunrise-sunset.org/json?lat=${lat}&lng=${lon}&formatted=0`,
  );
  if (!res.ok) {
    setHTML(
      "sun-times-content",
      `<p style="padding:12px;">Error loading sun times.</p>`,
    );
    return;
  }

  const data = await res.json();
  const r = data.results || {};

  const cartona = `
    <div class="sun-times-layout">
      <div class="sun-main-card">
        <div class="sun-main-header">
          <div class="sun-location">
            <h2><i class="fa-solid fa-location-dot"></i> ${city}</h2>
            <p>Sun times for your selected location</p>
          </div>
        </div>

        <div class="sun-times-grid">
          <div class="sun-time-card sunrise">
            <div class="icon"><i class="fa-solid fa-sun"></i></div>
            <div class="label">Sunrise</div>
            <div class="time">${r.sunrise || "N/A"}</div>
          </div>

          <div class="sun-time-card sunset">
            <div class="icon"><i class="fa-solid fa-sun"></i></div>
            <div class="label">Sunset</div>
            <div class="time">${r.sunset || "N/A"}</div>
          </div>

          <div class="sun-time-card daylight">
            <div class="icon"><i class="fa-solid fa-hourglass-half"></i></div>
            <div class="label">Day Length</div>
            <div class="time">${r.day_length || "N/A"}</div>
          </div>
        </div>
      </div>
    </div>
  `;

  setHTML("sun-times-content", cartona);
}

// =========================================================
// VIEW 6: CURRENCY (ExchangeRate API)
// =========================================================
const amountInput = $("currency-amount");
const fromSelect = $("currency-from");
const toSelect = $("currency-to");
const convertBtn = $("convert-btn");
const swapBtn = $("swap-currencies-btn");

async function initCurrencyView() {
  // bind once
  if (convertBtn && !convertBtn.dataset.bound) {
    convertBtn.dataset.bound = "1";
    convertBtn.addEventListener("click", convertCurrency);
  }
  if (swapBtn && !swapBtn.dataset.bound) {
    swapBtn.dataset.bound = "1";
    swapBtn.addEventListener("click", function () {
      if (!fromSelect || !toSelect) return;
      const temp = fromSelect.value;
      fromSelect.value = toSelect.value;
      toSelect.value = temp;
    });
  }

  // fill selects from latest USD rates
  const res = await fetch(
    `https://v6.exchangerate-api.com/v6/${EXCHANGE_KEY}/latest/USD`,
  );
  if (!res.ok) return;

  const data = await res.json();
  const rates = data.conversion_rates || {};

  if (fromSelect && !fromSelect.dataset.filled) {
    fromSelect.dataset.filled = "1";
    let cartona = "";
    const keys = Object.keys(rates);
    for (let i = 0; i < keys.length; i++) {
      cartona += `<option value="${keys[i]}">${keys[i]}</option>`;
    }
    fromSelect.innerHTML = cartona;
    fromSelect.value = "USD";
  }

  if (toSelect && !toSelect.dataset.filled) {
    toSelect.dataset.filled = "1";
    let cartona = "";
    const keys = Object.keys(rates);
    for (let i = 0; i < keys.length; i++) {
      cartona += `<option value="${keys[i]}">${keys[i]}</option>`;
    }
    toSelect.innerHTML = cartona;
    toSelect.value = "EGP";
  }

  // popular cards
  let pop = "";
  const wanted = ["EUR", "GBP", "EGP", "AED", "SAR", "JPY", "CAD", "INR"];
  for (let i = 0; i < wanted.length; i++) {
    const code = wanted[i];
    pop += `
      <div class="popular-currency-card">
        <img src="https://flagcdn.com/w40/${code === "EUR" ? "eu" : code.substring(0, 2).toLowerCase()}.png" alt="${code}" class="flag">
        <div class="info"><div class="code">${code}</div><div class="name">${code}</div></div>
        <div class="rate">${rates[code] != null ? rates[code] : "-"}</div>
      </div>
    `;
  }
  setHTML("popular-currencies", pop);
}

async function convertCurrency() {
  if (!amountInput || !fromSelect || !toSelect) return;

  const amount = Number(amountInput.value || 0);
  const from = fromSelect.value;
  const to = toSelect.value;

  const res = await fetch(
    `https://v6.exchangerate-api.com/v6/${EXCHANGE_KEY}/pair/${from}/${to}/${amount}`,
  );
  if (!res.ok) {
    setHTML(
      "currency-result",
      `<p style="padding:12px;">Error converting.</p>`,
    );
    return;
  }

  const data = await res.json();
  const result = data.conversion_result != null ? data.conversion_result : 0;
  const rate = data.conversion_rate != null ? data.conversion_rate : 0;

  setHTML(
    "currency-result",
    `
    <div class="currency-result">
      <div class="conversion-display">
        <div class="conversion-from">
          <span class="amount">${amount}</span>
          <span class="currency-code">${from}</span>
        </div>
        <div class="conversion-equals"><i class="fa-solid fa-equals"></i></div>
        <div class="conversion-to">
          <span class="amount">${result}</span>
          <span class="currency-code">${to}</span>
        </div>
      </div>
      <div class="exchange-rate-info">
        <p>1 ${from} = ${rate} ${to}</p>
      </div>
    </div>
    `,
  );
}

// =========================================================
// MY PLANS (LocalStorage) - SAVE / DELETE / CLEAR / FILTER
// =========================================================
const PLANS_KEY = "wanderlust_plans_v1";

function getPlans() {
  const raw = localStorage.getItem(PLANS_KEY);
  if (!raw) return [];
  return JSON.parse(raw);
}
function setPlans(arr) {
  localStorage.setItem(PLANS_KEY, JSON.stringify(arr));
  updatePlansUICounts();
}
function addPlan(obj) {
  const plans = getPlans();
  // no duplicates
  for (let i = 0; i < plans.length; i++) {
    if (plans[i].id === obj.id) return;
  }
  plans.unshift(obj);
  setPlans(plans);
}
function deletePlan(id) {
  const plans = getPlans();
  let newArr = [];
  for (let i = 0; i < plans.length; i++) {
    if (plans[i].id !== id) newArr.push(plans[i]);
  }
  setPlans(newArr);
}
function clearAllPlans() {
  setPlans([]);
}

// UI counts (sidebar badge + stats)
function updatePlansUICounts() {
  const plans = getPlans();
  const count = plans.length;

  if (plansBadge) {
    plansBadge.textContent = count;
    if (count > 0) plansBadge.classList.remove("hidden");
    else plansBadge.classList.add("hidden");
  }

  if (statSaved) statSaved.textContent = count;
}

// render plans page
function renderPlans(filter) {
  const plans = getPlans();

  const filterAll = $("filter-all-count");
  const filterHoliday = $("filter-holiday-count");
  const filterEvent = $("filter-event-count");
  const filterLW = $("filter-lw-count");

  let hCount = 0,
    eCount = 0,
    lwCount = 0;
  for (let i = 0; i < plans.length; i++) {
    if (plans[i].kind === "holiday") hCount++;
    if (plans[i].kind === "event") eCount++;
    if (plans[i].kind === "longweekend") lwCount++;
  }

  if (filterAll) filterAll.textContent = plans.length;
  if (filterHoliday) filterHoliday.textContent = hCount;
  if (filterEvent) filterEvent.textContent = eCount;
  if (filterLW) filterLW.textContent = lwCount;

  // filter list
  let list = [];
  if (!filter || filter === "all") list = plans;
  else {
    for (let i = 0; i < plans.length; i++) {
      if (plans[i].kind === filter) list.push(plans[i]);
    }
  }

  if (list.length === 0) {
    setHTML(
      "plans-content",
      `
      <div class="empty-state">
        <div class="empty-icon"><i class="fa-solid fa-heart-crack"></i></div>
        <h3>No Saved Plans Yet</h3>
        <p>Start exploring and save holidays, events, or long weekends you like!</p>
        <button class="btn-primary" id="start-exploring-btn">
          <i class="fa-solid fa-compass"></i> Start Exploring
        </button>
      </div>
      `,
    );

    const btn = $("start-exploring-btn");
    if (btn) {
      btn.addEventListener("click", function () {
        location.hash = "dashboard";
      });
    }
    return;
  }

  let cartona = "";
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    cartona += `
      <div class="holiday-card">
        <div class="holiday-card-header">
          <div class="holiday-date-box">
            <span class="day">#</span>
            <span class="month">${p.kind}</span>
          </div>
          <button class="holiday-action-btn" data-del="1" data-id="${p.id}">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>

        <h3>${p.title || "N/A"}</h3>
        <p class="holiday-name">${p.sub || ""}</p>

        <div class="holiday-card-footer">
          <span class="holiday-day-badge">
            <i class="fa-regular fa-calendar"></i> ${p.date || ""}
          </span>
          <span class="holiday-type-badge">${p.kind}</span>
        </div>

        ${p.link ? `<div style="padding:10px 14px;"><a target="_blank" href="${p.link}" class="btn-buy-ticket"><i class="fa-solid fa-link"></i> Open</a></div>` : ""}
      </div>
    `;
  }

  setHTML("plans-content", cartona);
}

// plans filters + clear all
const planFilters = document.querySelectorAll(".plan-filter");
for (let i = 0; i < planFilters.length; i++) {
  planFilters[i].addEventListener("click", function () {
    for (let j = 0; j < planFilters.length; j++) {
      planFilters[j].classList.remove("active");
    }
    planFilters[i].classList.add("active");

    const f = planFilters[i].dataset.filter;
    renderPlans(f);
  });
}

const clearAllBtn = $("clear-all-plans-btn");
if (clearAllBtn) {
  clearAllBtn.addEventListener("click", function () {
    clearAllPlans();
    renderPlans("all");
  });
}

// =========================================================
// SAVE BUTTONS (Event Delegation) - works for all views
// =========================================================
document.addEventListener("click", function (e) {
  const btnSave = e.target.closest("[data-save='1']");
  if (btnSave) {
    const obj = {
      id: btnSave.dataset.id,
      kind: btnSave.dataset.kind,
      title: btnSave.dataset.title || "",
      sub: btnSave.dataset.sub || "",
      date: btnSave.dataset.date || "",
      country: btnSave.dataset.country || "",
      link: btnSave.dataset.link || "",
    };
    addPlan(obj);
    updatePlansUICounts();
    if (location.hash.replace("#", "") === "my-plans") renderPlans("all");
    return;
  }

  const btnDel = e.target.closest("[data-del='1']");
  if (btnDel) {
    deletePlan(btnDel.dataset.id);
    renderPlans("all");
    return;
  }
});

// init counts on load
updatePlansUICounts();

// ================================
// START
// ================================
renderRoute();
