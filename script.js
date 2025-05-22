// ====== API KEY та базовий URL OpenWeatherMap ======
const API_KEY = 'e955ef0fae626b6db77f1000b362874e'; // Замените на ваш собственный API ключ OpenWeatherMap
const BASE_URL = 'https://api.openweathermap.org/data/2.5/';

// ====== Получение ссылок на DOM-элементы ======
const cityInput = document.getElementById('city-input');
const searchButton = document.getElementById('search-button');
const currentLocationButton = document.getElementById('current-location-button');
const cityNameElement = document.getElementById('city-name');
const tempValueElement = document.getElementById('temp-value');
const weatherDescriptionElement = document.getElementById('weather-description');
const weatherIconElement = document.getElementById('weather-icon');
const feelsLikeValueElement = document.getElementById('feels-like-value');
const humidityValueElement = document.getElementById('humidity-value');
const windSpeedValueElement = document.getElementById('wind-speed-value');
const pressureValueElement = document.getElementById('pressure-value');
const sunriseTimeElement = document.getElementById('sunrise-time');
const sunsetTimeElement = document.getElementById('sunset-time');
const uvIndexValueElement = document.getElementById('uv-index-value');
const visibilityValueElement = document.getElementById('visibility-value');
const forecastContainer = document.getElementById('forecast-container');
const hourlyForecastContainer = document.getElementById('hourly-forecast-container');
const lastUpdatedElement = document.getElementById('last-updated');
const loader = document.getElementById('loader');
const celsiusRadio = document.getElementById('celsius');
const fahrenheitRadio = document.getElementById('fahrenheit');
const themeToggleButton = document.getElementById('theme-toggle');
const backgroundAnimation = document.getElementById('background-animation');
const savedCitiesContainer = document.getElementById('saved-cities-container');
const weatherApp = document.querySelector('.weather-app'); // Для эффекта параллакса

let currentUnit = 'metric';
let currentCityData = null;
let currentWeatherData = null;
let savedCities = new Set();

// ====== Инициализация приложения при загрузке страницы ======
document.addEventListener('DOMContentLoaded', () => {
    loadTheme();
    loadSavedCities();
    getWeatherByCurrentLocation();
    setupParallaxEffect(); // Настройка эффекта параллакса
});

// ====== Обработчики событий ======
searchButton.addEventListener('click', () => {
    const city = cityInput.value.trim();
    if (city) {
        getWeatherByCity(city);
        addCityToSaved(city);
    } else {
        displayError('Пожалуйста, введите название города.');
    }
});

cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchButton.click();
    }
});

currentLocationButton.addEventListener('click', getWeatherByCurrentLocation);

celsiusRadio.addEventListener('change', () => {
    currentUnit = 'metric';
    updateWeatherDisplay();
});

fahrenheitRadio.addEventListener('change', () => {
    currentUnit = 'imperial';
    updateWeatherDisplay();
});

themeToggleButton.addEventListener('click', toggleTheme);

// ====== Функции для работы с API OpenWeatherMap ======

async function fetchWeatherData(url) {
    showLoader();
    try {
        const response = await fetch(url);
        if (!response.ok) {
            if (response.status === 404) {
                throw new Error('Город не найден. Проверьте название.');
            }
            throw new Error(`Ошибка HTTP: ${response.status}`);
        }
        const data = await response.json();
        hideLoader();
        return data;
    } catch (error) {
        hideLoader();
        displayError(error.message);
        console.error('Ошибка при получении данных о погоде:', error);
        return null;
    }
}

async function getWeatherByCity(city) {
    const weatherUrl = `${BASE_URL}weather?q=${city}&appid=${API_KEY}&units=metric&lang=ru`;
    const forecastUrl = `${BASE_URL}forecast?q=${city}&appid=${API_KEY}&units=metric&lang=ru`;

    const weatherData = await fetchWeatherData(weatherUrl);
    const forecastData = await fetchWeatherData(forecastUrl);

    if (weatherData && forecastData) {
        currentWeatherData = { weather: weatherData, forecast: forecastData };
        currentCityData = { name: weatherData.name, lat: weatherData.coord.lat, lon: weatherData.coord.lon };
        updateWeatherDisplay();
        getUvIndex(weatherData.coord.lat, weatherData.coord.lon);
    }
}

async function getWeatherByCurrentLocation() {
    showLoader();
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(async (position) => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;
            const weatherUrl = `${BASE_URL}weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=ru`;
            const forecastUrl = `${BASE_URL}forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=ru`;

            const weatherData = await fetchWeatherData(weatherUrl);
            const forecastData = await fetchWeatherData(forecastUrl);

            if (weatherData && forecastData) {
                currentWeatherData = { weather: weatherData, forecast: forecastData };
                currentCityData = { name: weatherData.name, lat: weatherData.coord.lat, lon: weatherData.coord.lon };
                updateWeatherDisplay();
                getUvIndex(lat, lon);
                addCityToSaved(weatherData.name);
            }
        }, (error) => {
            hideLoader();
            console.error('Ошибка геолокации:', error);
            displayError('Не удалось определить текущее местоположение. Попробуйте ввести город вручную.');
        });
    } else {
        hideLoader();
        displayError('Геолокация не поддерживается вашим браузером.');
    }
}

async function getUvIndex(lat, lon) {
    // UV-индекс обычно не возвращается в стандартных weather/forecast запросах OpenWeatherMap.
    // Если вы используете One Call API, он там есть.
    // Для нашего текущего API, мы просто показываем "Н/Д".
    uvIndexValueElement.textContent = 'Н/Д';
}

// ====== Функции для обновления UI ======

function updateWeatherDisplay() {
    if (!currentWeatherData) {
        displayEmptyState('Не удалось загрузить данные о погоде.');
        return;
    }

    const { weather, forecast } = currentWeatherData;

    cityNameElement.textContent = weather.name;
    const temp = convertTemperature(weather.main.temp, currentUnit);
    tempValueElement.textContent = Math.round(temp);
    weatherDescriptionElement.textContent = weather.weather[0].description.charAt(0).toUpperCase() + weather.weather[0].description.slice(1);
    weatherIconElement.src = `https://openweathermap.org/img/wn/${weather.weather[0].icon}@2x.png`;
    weatherIconElement.alt = weather.weather[0].description;

    const feelsLikeTemp = convertTemperature(weather.main.feels_like, currentUnit);
    feelsLikeValueElement.textContent = `${Math.round(feelsLikeTemp)}°${currentUnit === 'metric' ? 'C' : 'F'}`;
    humidityValueElement.textContent = `${weather.main.humidity}%`;
    windSpeedValueElement.textContent = `${convertWindSpeed(weather.wind.speed, currentUnit)} ${currentUnit === 'metric' ? 'м/с' : 'миль/ч'}`;
    pressureValueElement.textContent = `${weather.main.pressure} гПа`;
    visibilityValueElement.textContent = `${(weather.visibility / 1000).toFixed(1)} км`;

    sunriseTimeElement.textContent = formatTime(weather.sys.sunrise, weather.timezone);
    sunsetTimeElement.textContent = formatTime(weather.sys.sunset, weather.timezone);

    lastUpdatedElement.textContent = `Последнее обновление: ${formatTime(weather.dt, weather.timezone)}`;

    displayFiveDayForecast(forecast, currentUnit);
    displayHourlyForecast(forecast, currentUnit);
    updateBackgroundAnimation(weather.weather[0].main, weather.weather[0].icon);

    hideError(); // Скрываем ошибки, если они были
    addTooltips(); // Добавляем подказки после обновления данных
}

function displayFiveDayForecast(forecastData, unit) {
    forecastContainer.innerHTML = '';
    const dailyForecasts = {};

    forecastData.list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const day = date.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' });

        if (!dailyForecasts[day]) {
            dailyForecasts[day] = {
                temps: [],
                icons: [],
                descriptions: [],
                date: date,
                minTemp: Infinity,
                maxTemp: -Infinity
            };
        }
        dailyForecasts[day].temps.push(item.main.temp);
        dailyForecasts[day].minTemp = Math.min(dailyForecasts[day].minTemp, item.main.temp_min);
        dailyForecasts[day].maxTemp = Math.max(dailyForecasts[day].maxTemp, item.main.temp_max);

        if (date.getHours() >= 12 && date.getHours() <= 15) {
            dailyForecasts[day].icons.push(item.weather[0].icon);
            dailyForecasts[day].descriptions.push(item.weather[0].description);
        }
    });

    const sortedDays = Object.keys(dailyForecasts).sort((a, b) => {
        return dailyForecasts[a].date.getTime() - dailyForecasts[b].date.getTime();
    });

    let count = 0;
    const today = new Date().getDate();

    for (const day of sortedDays) {
        if (dailyForecasts[day].date.getDate() === today && count === 0) {
             continue;
        }
        if (count >= 5) break;

        const data = dailyForecasts[day];
        const avgTemp = data.temps.reduce((sum, t) => sum + t, 0) / data.temps.length;
        const icon = data.icons.length > 0 ? data.icons[0] : '01d';
        const description = data.descriptions.length > 0 ? data.descriptions[0] : 'Ясно';
        const minTemp = convertTemperature(data.minTemp, unit);
        const maxTemp = convertTemperature(data.maxTemp, unit);

        const forecastItem = document.createElement('div');
        forecastItem.classList.add('forecast-item', 'tooltip');
        forecastItem.innerHTML = `
            <div class="date">${day}</div>
            <img src="https://openweathermap.org/img/wn/${icon}.png" alt="${description}">
            <div class="day-temp">${Math.round(convertTemperature(avgTemp, unit))}°${unit === 'metric' ? 'C' : 'F'}</div>
            <div class="forecast-description">${description.charAt(0).toUpperCase() + description.slice(1)}</div>
            <span class="tooltip-text">Мин: ${Math.round(minTemp)}° / Макс: ${Math.round(maxTemp)}°</span>
        `;
        forecastContainer.appendChild(forecastItem);
        count++;
    }
}

function displayHourlyForecast(forecastData, unit) {
    hourlyForecastContainer.innerHTML = '';

    const now = new Date();
    const next24Hours = forecastData.list.filter(item => {
        const itemDate = new Date(item.dt * 1000);
        return itemDate >= now && itemDate <= new Date(now.getTime() + 24 * 60 * 60 * 1000);
    }).slice(0, 8);

    if (next24Hours.length === 0) {
        hourlyForecastContainer.innerHTML = '<p class="error-message">Нет данных для почасового прогноза.</p>';
        return;
    }

    next24Hours.forEach(item => {
        const date = new Date(item.dt * 1000);
        const time = date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', hour12: false });
        const temp = convertTemperature(item.main.temp, unit);
        const icon = item.weather[0].icon;
        const description = item.weather[0].description;
        const feelsLikeHourly = convertTemperature(item.main.feels_like, unit);
        const humidityHourly = item.main.humidity;

        const hourlyItem = document.createElement('div');
        hourlyItem.classList.add('hourly-forecast-item', 'tooltip');
        hourlyItem.innerHTML = `
            <div class="time">${time}</div>
            <img src="https://openweathermap.org/img/wn/${icon}.png" alt="${description}">
            <div class="temp">${Math.round(temp)}°${unit === 'metric' ? 'C' : 'F'}</div>
            <div class="description-small">${description.charAt(0).toUpperCase() + description.slice(1)}</div>
            <span class="tooltip-text">Ощущается как: ${Math.round(feelsLikeHourly)}°<br>Влажность: ${humidityHourly}%</span>
        `;
        hourlyForecastContainer.appendChild(hourlyItem);
    });
}

function convertTemperature(temp, unit) {
    if (unit === 'imperial') {
        return (temp * 9 / 5) + 32;
    }
    return temp;
}

function convertWindSpeed(speed, unit) {
    if (unit === 'imperial') {
        return (speed * 2.23694).toFixed(1);
    }
    return speed.toFixed(1);
}

function formatTime(timestamp, timezoneOffsetSeconds) {
    const date = new Date(timestamp * 1000);
    const localTime = new Date(date.getTime() + timezoneOffsetSeconds * 1000);
    const options = { hour: '2-digit', minute: '2-digit', hour12: false };
    return localTime.toLocaleTimeString('ru-RU', options);
}

function showLoader() {
    loader.style.display = 'flex';
}

function hideLoader() {
    loader.style.display = 'none';
}

function displayError(message) {
    // Централизованная функция для отображения ошибок
    const errorDiv = document.createElement('div');
    errorDiv.classList.add('error-message');
    errorDiv.textContent = message;

    // Очищаем и добавляем сообщение об ошибке в главный контейнер
    forecastContainer.innerHTML = '';
    hourlyForecastContainer.innerHTML = '';
    savedCitiesContainer.innerHTML = ''; // Очищаем сохраненные города при глобальной ошибке

    // Показываем сообщение в центре app, если это ошибка поиска
    cityNameElement.textContent = 'Ошибка';
    tempValueElement.textContent = '--';
    weatherDescriptionElement.textContent = '';
    weatherIconElement.src = '';
    feelsLikeValueElement.textContent = '--';
    humidityValueElement.textContent = '--';
    windSpeedValueElement.textContent = '--';
    pressureValueElement.textContent = '--';
    sunriseTimeElement.textContent = '--:--';
    sunsetTimeElement.textContent = '--:--';
    uvIndexValueElement.textContent = '--';
    visibilityValueElement.textContent = '--';
    lastUpdatedElement.textContent = 'Последнее обновление: --:--';

    // Добавляем сообщение в main-info, чтобы оно было видно
    const mainInfo = document.querySelector('.main-info');
    if (!mainInfo.querySelector('.error-message')) { // Избегаем дублирования
        mainInfo.appendChild(errorDiv);
    }
    removeBackgroundAnimations();
}

function hideError() {
    const errorMessage = document.querySelector('.error-message');
    if (errorMessage) {
        errorMessage.remove();
    }
}

function displayEmptyState(message) {
    // Отображение пустого состояния, когда нет данных (например, при первом запуске)
    cityNameElement.textContent = 'Добро пожаловать!';
    tempValueElement.textContent = '--';
    weatherDescriptionElement.textContent = message;
    weatherIconElement.src = 'https://openweathermap.org/img/wn/01d@2x.png'; // Дефолтная иконка
    feelsLikeValueElement.textContent = '--';
    humidityValueElement.textContent = '--';
    windSpeedValueElement.textContent = '--';
    pressureValueElement.textContent = '--';
    sunriseTimeElement.textContent = '--:--';
    sunsetTimeElement.textContent = '--:--';
    uvIndexValueElement.textContent = '--';
    visibilityValueElement.textContent = '--';
    forecastContainer.innerHTML = '<p class="empty-state-message" style="color: var(--label-color);">Начните поиск, чтобы увидеть прогноз.</p>';
    hourlyForecastContainer.innerHTML = '<p class="empty-state-message" style="color: var(--label-color);">Почасовой прогноз будет здесь.</p>';
    lastUpdatedElement.textContent = 'Последнее обновление: --:--';
    removeBackgroundAnimations();
}

// ====== Функции для работы с темами ======
function toggleTheme() {
    const isDarkTheme = document.body.classList.toggle('dark-theme');
    localStorage.setItem('theme', isDarkTheme ? 'dark' : 'light');
    // Обновляем анимации после смены темы, так как их цвета могут зависеть от темы
    updateBackgroundAnimation(currentWeatherData?.weather?.weather[0]?.main, currentWeatherData?.weather?.weather[0]?.icon);
}

function loadTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-theme');
    } else {
        document.body.classList.remove('dark-theme');
    }
}

// ====== Функции для работы с сохраненными городами ======

function addCityToSaved(city) {
    const normalizedCity = city.toLowerCase();
    if (!savedCities.has(normalizedCity)) {
        savedCities.add(normalizedCity);
        localStorage.setItem('savedCities', JSON.stringify(Array.from(savedCities)));
        renderSavedCities();
    }
}

function removeCityFromSaved(cityToRemove) {
    const normalizedCityToRemove = cityToRemove.toLowerCase();
    savedCities.delete(normalizedCityToRemove);
    localStorage.setItem('savedCities', JSON.stringify(Array.from(savedCities)));
    renderSavedCities();
}

function loadSavedCities() {
    const storedCities = localStorage.getItem('savedCities');
    if (storedCities) {
        savedCities = new Set(JSON.parse(storedCities));
    }
    renderSavedCities();
}

function renderSavedCities() {
    savedCitiesContainer.innerHTML = '';
    if (savedCities.size === 0) {
        savedCitiesContainer.innerHTML = '<p class="no-saved-cities-message" style="color: var(--label-color); font-size: 0.9em;">Сохраненных городов нет. Введите город для поиска.</p>';
        return;
    }
    savedCities.forEach(city => {
        const cityItem = document.createElement('div');
        cityItem.classList.add('saved-city-item');
        cityItem.innerHTML = `
            <span class="saved-city-name">${city.charAt(0).toUpperCase() + city.slice(1)}</span>
            <button class="remove-city-button" title="Удалить город">&times;</button>
        `;
        cityItem.querySelector('.saved-city-name').addEventListener('click', () => {
            getWeatherByCity(city);
            cityInput.value = city;
        });
        cityItem.querySelector('.remove-city-button').addEventListener('click', (e) => {
            e.stopPropagation();
            removeCityFromSaved(city);
        });
        savedCitiesContainer.appendChild(cityItem);
    });
}

// ====== Функции для управления фоновыми анимациями ======

function removeBackgroundAnimations() {
    // Добавим класс для скрытия, чтобы transition сработал
    backgroundAnimation.style.opacity = '0';
    setTimeout(() => {
        while (backgroundAnimation.firstChild) {
            backgroundAnimation.removeChild(backgroundAnimation.firstChild);
        }
        document.body.classList.remove(
            'clear-sky', 'clouds', 'rain', 'snow', 'thunderstorm', 'mist',
            'haze', 'fog', 'smoke', 'dust', 'sand', 'ash', 'squall', 'tornado', 'night'
        );
        backgroundAnimation.style.opacity = '1'; // Возвращаем видимость для новых анимаций
    }, 1000); // Задержка равна времени transition opacity
}

function updateBackgroundAnimation(weatherCondition, iconCode) {
    // Если данные о погоде не загружены, не пытаемся обновить анимацию
    if (!weatherCondition || !iconCode) {
        removeBackgroundAnimations();
        return;
    }

    // Сохраняем текущие элементы, чтобы удалить их после того, как новые анимации появятся
    const oldElements = Array.from(backgroundAnimation.children);

    const isDay = iconCode.endsWith('d');
    const isNight = iconCode.endsWith('n');

    removeBackgroundAnimations(); // Запускаем процесс удаления старых и добавления новых

    // Задержка, чтобы старые анимации исчезли перед появлением новых
    setTimeout(() => {
        if (isNight) {
            document.body.classList.add('night');
            for (let i = 0; i < 50; i++) {
                const star = document.createElement('div');
                star.classList.add('animated-element', 'star');
                star.style.top = `${Math.random() * 100}%`;
                star.style.left = `${Math.random() * 100}%`;
                star.style.animationDelay = `${Math.random() * 2}s`;
                backgroundAnimation.appendChild(star);
            }
        }

        switch (weatherCondition.toLowerCase()) {
            case 'clear':
                if (isDay) {
                    document.body.classList.add('clear-sky');
                    const sun = document.createElement('div');
                    sun.classList.add('animated-element', 'sun-svg');
                    sun.innerHTML = `
                        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/>
                            <path d="M12 7h-2v3H7v2h3v2h2v-2h3v-2h-3V7z"/>
                        </svg>
                    `;
                    backgroundAnimation.appendChild(sun);
                }
                break;
            case 'clouds':
                document.body.classList.add('clouds');
                for (let i = 0; i < 3; i++) {
                    const cloud = document.createElement('div');
                    cloud.classList.add('animated-element', 'cloud-shape');
                    cloud.style.animationDelay = `${i * 5}s`;
                    backgroundAnimation.appendChild(cloud);
                }
                break;
            case 'rain':
            case 'drizzle':
                document.body.classList.add('rain');
                for (let i = 0; i < 70; i++) {
                    const drop = document.createElement('div');
                    drop.classList.add('animated-element', 'rain-drop');
                    drop.style.left = `${Math.random() * 100}vw`;
                    drop.style.top = `${Math.random() * 100}vh`;
                    drop.style.animationDelay = `${Math.random() * 2}s`;
                    drop.style.animationDuration = `${0.5 + Math.random() * 0.5}s`;
                    backgroundAnimation.appendChild(drop);
                }
                break;
            case 'snow':
                document.body.classList.add('snow');
                for (let i = 0; i < 100; i++) {
                    const snowflake = document.createElement('div');
                    snowflake.classList.add('animated-element', 'snowflake');
                    snowflake.style.left = `${Math.random() * 100}vw`;
                    snowflake.style.top = `${Math.random() * 100}vh`;
                    snowflake.style.animationDelay = `${Math.random() * 5}s`;
                    snowflake.style.animationDuration = `${5 + Math.random() * 5}s`;
                    backgroundAnimation.appendChild(snowflake);
                }
                break;
            case 'thunderstorm':
                document.body.classList.add('thunderstorm');
                for (let i = 0; i < 70; i++) {
                    const drop = document.createElement('div');
                    drop.classList.add('animated-element', 'rain-drop');
                    drop.style.left = `${Math.random() * 100}vw`;
                    drop.style.top = `${Math.random() * 100}vh`;
                    drop.style.animationDelay = `${Math.random() * 2}s`;
                    drop.style.animationDuration = `${0.5 + Math.random() * 0.5}s`;
                    backgroundAnimation.appendChild(drop);
                }
                const lightning = document.createElement('div');
                lightning.classList.add('animated-element', 'lightning-flash');
                lightning.style.left = `${Math.random() * 80 + 10}%`;
                lightning.style.top = `${Math.random() * 30 + 10}%`;
                lightning.style.animationDelay = `${Math.random() * 5}s`;
                backgroundAnimation.appendChild(lightning);
                break;
            case 'mist':
            case 'haze':
            case 'fog':
            case 'smoke':
            case 'dust':
            case 'sand':
            case 'ash':
            case 'squall':
            case 'tornado':
                document.body.classList.add('mist');
                for (let i = 0; i < 3; i++) {
                    const fog = document.createElement('div');
                    fog.classList.add('animated-element', 'fog-element');
                    backgroundAnimation.appendChild(fog);
                }
                break;
            default:
                break;
        }
    }, 1000); // Должно соответствовать transition opacity в CSS
}

// ====== Функции для подказок (Tooltips) ======
function addTooltips() {
    // Удаляем старые подказки, чтобы избежать дублирования
    document.querySelectorAll('.tooltip-text').forEach(el => el.remove());

    // Добавляем подказки для элементов деталей
    const detailItems = document.querySelectorAll('.details-info .detail-item');
    detailItems.forEach(item => {
        if (!item.classList.contains('tooltip')) { // Чтобы не добавлять дважды
            item.classList.add('tooltip');
            let tooltipText = '';
            const label = item.querySelector('.label').textContent.replace(':', '');
            const value = item.querySelector('div:not(.label)').textContent;

            switch (label) {
                case 'Ощущается как':
                    tooltipText = 'Как температура ощущается на самом деле, учитывая влажность и ветер.';
                    break;
                case 'Влажность':
                    tooltipText = 'Количество водяного пара в воздухе.';
                    break;
                case 'Скорость ветра':
                    tooltipText = 'Скорость движения воздуха.';
                    break;
                case 'Давление':
                    tooltipText = 'Атмосферное давление на уровне моря.';
                    break;
                case 'Восход':
                    tooltipText = 'Время восхода солнца.';
                    break;
                case 'Закат':
                    tooltipText = 'Время захода солнца.';
                    break;
                case 'УФ-индекс':
                    tooltipText = 'Индекс ультрафиолетового излучения (чем выше, тем опаснее).';
                    break;
                case 'Видимость':
                    tooltipText = 'Расстояние, на которое можно видеть.';
                    break;
                default:
                    tooltipText = `Подробности о ${label.toLowerCase()}`;
            }

            const span = document.createElement('span');
            span.classList.add('tooltip-text');
            span.textContent = tooltipText;
            item.appendChild(span);
        }
    });

    // Для прогноза на 5 дней и почасового прогноза подказки добавляются напрямую в displayForecast/displayHourlyForecast
}

// ====== Эффект параллакса для карточки ======
function setupParallaxEffect() {
    const app = document.querySelector('.weather-app'); // Получаем главный контейнер приложения

    if (!app) {
        console.warn("Элемент .weather-app не найден. Параллакс эффект не будет установлен.");
        return;
    }

    // Регулируйте эти значения для контроля силы параллакса
    const parallaxStrength = 0.08; // Уменьшите это значение для меньшего угла поворота (было 0.1 или 0.15)
    const shadowStrength = 0.3; // Для тени, можно тоже регулировать

    app.addEventListener('mousemove', (e) => {
        const { clientX, clientY } = e;
        const { offsetWidth, offsetHeight } = app;
        const { left, top } = app.getBoundingClientRect();

        // Вычисляем положение курсора относительно центра элемента
        const centerX = left + offsetWidth / 2;
        const centerY = top + offsetHeight / 2;

        const deltaX = (clientX - centerX) / offsetWidth;
        const deltaY = (clientY - centerY) / offsetHeight;

        // Вычисляем угол поворота. Умножаем на "parallaxStrength"
        const rotateY = deltaX * 20 * parallaxStrength; // Угол поворота по Y (горизонтальный)
        const rotateX = -deltaY * 20 * parallaxStrength; // Угол поворота по X (вертикальный), инвертируем

        // Применяем трансформацию к элементу
        app.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;

        // Опционально: регулировка тени
        const shadowX = -deltaX * 30 * shadowStrength; // Смещение тени по X
        const shadowY = -deltaY * 30 * shadowStrength; // Смещение тени по Y
        app.style.boxShadow = `${shadowX}px ${shadowY}px 60px var(--shadow-medium)`;
    });

    // Добавляем обработчик для сброса трансформации при уходе курсора
    app.addEventListener('mouseleave', () => {
        app.style.transform = 'rotateX(0deg) rotateY(0deg)';
        app.style.boxShadow = '0 25px 60px var(--shadow-medium)'; // Сброс тени
    });
}