/**
 * SWASTHANET - MAIN APPLICATION LOGIC
 * 
 * Handles:
 * - Application flow and state management
 * - Profile management (create, edit, delete)
 * - Daily health check data collection and storage
 * - localStorage persistence
 * - UI updates and transitions
 * - Chart rendering
 * - Context-aware adaptation
 */

class SwasthaNetApp {
    constructor() {
        // App state
        this.profile = null;
        this.healthChecks = [];
        this.currentRiskAssessment = null;
        this.baseline = null;
        this.lastSymptomAnalysis = null;
        this.currentWeather = null;

        // DOM elements
        this.elements = {
            app: document.getElementById('app'),
            disclaimerScreen: document.getElementById('disclaimerScreen'),
            profileScreen: document.getElementById('profileScreen'),
            dashboardScreen: document.getElementById('dashboardScreen'),
            editProfileModal: document.getElementById('editProfileModal'),
            fullscreenChartModal: document.getElementById('fullscreenChartModal'),
            fullscreenCanvas: document.getElementById('fullscreenCanvas'),
            fullscreenChartTitle: document.getElementById('fullscreenChartTitle'),
            chartStats: document.getElementById('chartStats'),
        };

        // Initialize
        this.init();

        // Silent Failure Handling
        window.addEventListener('error', (event) => {
            console.error('Global Error:', event.error);
            alert('⚠️ Something went wrong: ' + event.message);
        });

        window.addEventListener('unhandledrejection', (event) => {
            console.error('Unhandled Promise Rejection:', event.reason);
        });
    }

    /**
     * Initialize application
     */
    init() {
        this.loadFromStorage();
        this.attachEventListeners();
        this.showAppropriateScreen();

        if (this.healthChecks.length > 0) {
            this.updateRiskAssessment();
        }

        this.updateUI();

        if (this.profile) {
            this.fetchWeatherForProfile();
        }

        if (typeof notificationService !== 'undefined') {
            notificationService.initialize().then(() => {
                console.log('Notification service initialized');
                if (this.profile) {
                    notificationService.scheduleHydrationReminders(this.profile);
                    notificationService.scheduleDailyCheckReminder();
                }
            });
        }

        window.addEventListener('storage', () => {
            this.loadFromStorage();
            this.updateUI();
        });
    }

    /**
     * Load data from localStorage
     */
    loadFromStorage() {
        try {
            const profile = localStorage.getItem('swasthanet_profile');
            const checks = localStorage.getItem('swasthanet_checks');

            this.profile = profile ? JSON.parse(profile) : null;
            this.healthChecks = checks ? JSON.parse(checks) : [];

            this.baseline = aiEngine.calculateBaseline(this.healthChecks);
        } catch (error) {
            console.error('Error loading from storage:', error);
        }
    }

    /**
     * Save data to localStorage
     */
    saveToStorage() {
        try {
            localStorage.setItem('swasthanet_profile', JSON.stringify(this.profile));
            localStorage.setItem('swasthanet_checks', JSON.stringify(this.healthChecks));
        } catch (error) {
            console.error('Error saving to storage:', error);
            if (error.name === 'QuotaExceededError') {
                alert('Storage limit exceeded. Please clear some old data.');
            }
        }
    }

    /**
     * Determine which screen to show
     */
    showAppropriateScreen() {
        const disclaimerShown = localStorage.getItem('swasthanet_disclaimer');

        if (!disclaimerShown) {
            this.showScreen('disclaimerScreen');
        } else if (!this.profile) {
            this.showScreen('profileScreen');
        } else {
            this.showScreen('dashboardScreen');
        }
    }

    /**
     * Show specific screen
     */
    showScreen(screenId) {
        Object.values(this.elements).forEach(elem => {
            if (elem && elem.classList) {
                elem.classList.remove('active');
            }
        });

        const screen = this.elements[screenId];
        if (screen) {
            screen.classList.add('active');
        }
    }

    /**
     * ATTACH EVENT LISTENERS
     */
    attachEventListeners() {
        const acceptBtn = document.getElementById('acceptDisclaimer');
        if (acceptBtn) {
            acceptBtn.addEventListener('click', () => {
                localStorage.setItem('swasthanet_disclaimer', 'true');
                this.showAppropriateScreen();
            });
        }

        const sidebarToggle = document.getElementById('sidebarToggle');
        const sidebarClose = document.getElementById('sidebarClose');
        const sidebar = document.getElementById('sidebar');

        if (sidebarToggle) {
            sidebarToggle.addEventListener('click', () => {
                sidebar.classList.toggle('active');
            });
        }

        if (sidebarClose) {
            sidebarClose.addEventListener('click', () => {
                sidebar.classList.remove('active');
            });
        }

        if (sidebar) {
            document.addEventListener('click', (e) => {
                if (!sidebar.contains(e.target) &&
                    e.target !== sidebarToggle &&
                    (!sidebarToggle || !sidebarToggle.contains(e.target))) {
                    sidebar.classList.remove('active');
                }
            });
        }

        document.getElementById('editProfileBtn')?.addEventListener('click', () => {
            this.openEditProfileModal();
            sidebar?.classList.remove('active');
        });

        document.getElementById('deleteAllBtn')?.addEventListener('click', () => this.deleteProfile());
        document.getElementById('resetDataBtn')?.addEventListener('click', () => this.resetAppData());
        document.getElementById('exportDataBtn')?.addEventListener('click', () => this.exportData());
        document.getElementById('aboutBtn')?.addEventListener('click', () => this.showAboutInfo());
        document.getElementById('disclaimerBtn')?.addEventListener('click', () => this.showDisclaimerAgain());
        document.getElementById('helpBtn')?.addEventListener('click', () => this.showHelpInfo());
        document.getElementById('viewProfileBtn')?.addEventListener('click', () => {
            this.openEditProfileModal();
            sidebar?.classList.remove('active');
        });

        document.getElementById('submitProfile')?.addEventListener('click', () => this.submitProfile());
        document.getElementById('closeEditModal')?.addEventListener('click', () => {
            this.elements.editProfileModal.classList.remove('active');
        });

        document.getElementById('saveProfileEdit')?.addEventListener('click', () => this.saveProfileEdit());
        document.getElementById('deleteProfile')?.addEventListener('click', () => this.deleteProfile());
        document.getElementById('submitHealthCheckBtn')?.addEventListener('click', () => this.submitHealthCheck());

        document.getElementById('refreshRisk')?.addEventListener('click', (e) => {
            this.updateRiskAssessment();
            e.target.style.opacity = '0.5';
            setTimeout(() => e.target.style.opacity = '1', 1000);
        });

        this.attachSliderListeners();
        this.attachTabListeners();

        this.elements.editProfileModal?.addEventListener('click', (e) => {
            if (e.target === this.elements.editProfileModal) {
                this.elements.editProfileModal.classList.remove('active');
            }
        });

        // Fullscreen Chart Listeners
        document.getElementById('fatigueChart')?.addEventListener('click', () => this.openFullscreenChart('fatigue'));
        document.getElementById('sleepChart')?.addEventListener('click', () => this.openFullscreenChart('sleep'));
        document.getElementById('recoveryChart')?.addEventListener('click', () => this.openFullscreenChart('recovery'));
        document.getElementById('closeChartModal')?.addEventListener('click', () => this.closeFullscreenChart());
        this.elements.fullscreenChartModal?.addEventListener('click', (e) => {
            if (e.target === this.elements.fullscreenChartModal) this.closeFullscreenChart();
        });
    }

    /**
     * Slider value displays
     */
    attachSliderListeners() {
        const sliderMap = {
            sleepDuration: 'sleepValue',
            fatigueLevel: 'fatigueValue',
            stressLevel: 'stressValue',
        };

        Object.entries(sliderMap).forEach(([sliderId, displayId]) => {
            const slider = document.getElementById(sliderId);
            const display = document.getElementById(displayId);

            if (slider && display) {
                slider.addEventListener('input', (e) => {
                    const value = parseFloat(e.target.value);
                    display.textContent = sliderId === 'sleepDuration' ? value + 'h' : Math.round(value);
                });
            }
        });
    }

    /**
     * Tab listeners
     */
    attachTabListeners() {
        document.querySelectorAll('.tab-button').forEach(button => {
            button.addEventListener('click', () => {
                const tabId = button.getAttribute('data-tab');
                this.switchTab(tabId);
            });
        });
    }

    /**
     * Switch tabs
     */
    switchTab(tabId) {
        document.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));

        document.querySelector(`[data-tab="${tabId}"]`)?.classList.add('active');
        document.getElementById(tabId)?.classList.add('active');

        this.renderChartForTab(tabId);
    }

    /**
     * PROFILE MANAGEMENT
     */
    submitProfile() {
        const profile = {
            age: parseInt(document.getElementById('age').value),
            sex: document.getElementById('sex').value,
            height: parseInt(document.getElementById('height').value),
            weight: parseFloat(document.getElementById('weight').value),
            occupation: document.getElementById('occupation').value,
            locationType: document.getElementById('locationType').value,
            locationName: document.getElementById('locationName').value.trim(),
            medicalConditions: document.getElementById('medicalConditions').value || '',
            createdAt: new Date().getTime(),
        };

        if (!profile.age || !profile.sex || !profile.height || !profile.weight ||
            !profile.occupation || !profile.locationType || !profile.locationName) {
            alert('Please fill in all required fields');
            return;
        }

        this.profile = profile;
        this.saveToStorage();
        this.showScreen('dashboardScreen');
        this.updateRiskAssessment(); // Add this!
        this.fetchWeatherForProfile();
        this.updateUI();
    }

    /**
     * WEATHER & AIR QUALITY SYSTEM
     */
    async fetchWeatherForProfile() {
        if (!this.profile || !this.profile.locationName) return;

        const city = this.profile.locationName;
        this.updateWeatherWidget({ temp: '--', condition: 'Updating...', location: city });

        try {
            const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=10&language=en&format=json`;
            const geoRes = await fetch(geoUrl);
            const geoData = await geoRes.json();

            const indianLocation = geoData.results ? geoData.results.find(r => r.country_code === 'IN') : geoData.results?.[0];

            if (!indianLocation) throw new Error('Location not found');

            const { latitude, longitude, name, admin1 } = indianLocation;
            const displayName = admin1 ? `${name}, ${admin1}` : name;

            const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&hourly=relativehumidity_2m`;
            const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=us_aqi`;

            const [weatherRes, aqiRes] = await Promise.all([fetch(weatherUrl), fetch(aqiUrl)]);
            const weatherData = await weatherRes.json();
            const aqiData = await aqiRes.json();

            if (weatherData.current_weather) {
                const currentHour = new Date().getHours();
                const humidity = weatherData.hourly?.relativehumidity_2m?.[currentHour] || '--';
                const aqi = aqiData.current?.us_aqi || '--';

                this.currentWeather = {
                    temp: weatherData.current_weather.temperature,
                    code: weatherData.current_weather.weathercode,
                    wind: weatherData.current_weather.windspeed,
                    humidity: humidity,
                    aqi: aqi,
                    location: displayName
                };

                this.updateWeatherWidget(this.currentWeather);

                // --- NEW: Trigger risk update when weather arrives ---
                this.updateRiskAssessment();
                this.updateUI();

                if (this.lastSymptomAnalysis) {
                    const seasonalAdvice = aiEngine.getSeasonalAdvice(this.currentWeather.temp, this.currentWeather.code);
                    this.showProbableCauses(this.lastSymptomAnalysis, seasonalAdvice);
                }
            }
        } catch (e) {
            console.error('Weather Fetch Error:', e);
            this.updateWeatherWidget({ temp: '--', condition: 'Error fetching weather', location: city });
        }
    }

    updateWeatherWidget(weather) {
        const widget = document.getElementById('weatherBadge');
        if (!widget) return;

        const iconEl = document.getElementById('weatherIcon');
        const locEl = document.getElementById('weatherLocation');
        const tempEl = document.getElementById('weatherTemp');
        const descEl = document.getElementById('weatherDesc');

        widget.style.display = 'flex';
        locEl.textContent = weather.location || 'Unknown';

        if (weather.temp !== '--') {
            const code = weather.code;
            let icon = '☀️';
            let desc = 'Clear';

            if (code >= 1 && code <= 3) { icon = '⛅'; desc = 'Cloudy'; }
            else if (code >= 45 && code <= 48) { icon = '🌫️'; desc = 'Foggy'; }
            else if (code >= 51 && code <= 67) { icon = '🌧️'; desc = 'Rainy'; }
            else if (code >= 71 && code <= 86) { icon = '❄️'; desc = 'Cold'; }
            else if (code >= 95) { icon = '⚡'; desc = 'Storm'; }

            let aqiText = '';
            let aqiStyle = '';
            if (weather.aqi !== '--') {
                if (weather.aqi <= 50) { aqiText = 'Good'; aqiStyle = 'color: #10b981;'; }
                else if (weather.aqi <= 100) { aqiText = 'Moderate'; aqiStyle = 'color: #f59e0b;'; }
                else if (weather.aqi <= 150) { aqiText = 'Poor'; aqiStyle = 'color: #f97316;'; }
                else { aqiText = 'Hazardous'; aqiStyle = 'color: #dc2626; font-weight: bold;'; }
            }

            tempEl.innerHTML = `${weather.temp}°C`;
            iconEl.textContent = icon;

            let bio = `${desc}`;
            if (weather.aqi !== '--') bio += ` | AQI: <span style="${aqiStyle}">${weather.aqi} (${aqiText})</span>`;
            if (weather.humidity !== '--') bio += ` | Hum: ${weather.humidity}%`;

            descEl.innerHTML = bio;

            if (weather.temp >= 35) {
                descEl.innerHTML += ' <span style="color:red; font-weight:bold;">(Heat Alert)</span>';
                iconEl.textContent = '🔥';
            }
        } else {
            descEl.textContent = weather.condition || 'Offline';
            tempEl.textContent = '--';
        }
    }

    /**
     * Edit profile methods
     */
    openEditProfileModal() {
        if (!this.profile) return;
        document.getElementById('editAge').value = this.profile.age;
        document.getElementById('editWeight').value = this.profile.weight;
        document.getElementById('editLocation').value = this.profile.locationName || '';
        document.getElementById('editOccupation').value = this.profile.occupation;
        document.getElementById('editMedicalConditions').value = this.profile.medicalConditions;
        this.elements.editProfileModal.classList.add('active');
    }

    saveProfileEdit() {
        if (!this.profile) return;
        this.profile.age = parseInt(document.getElementById('editAge').value);
        this.profile.weight = parseFloat(document.getElementById('editWeight').value);
        this.profile.occupation = document.getElementById('editOccupation').value;
        this.profile.medicalConditions = document.getElementById('editMedicalConditions').value;
        this.profile.locationName = document.getElementById('editLocation').value;

        this.saveToStorage();
        this.elements.editProfileModal.classList.remove('active');
        this.updateRiskAssessment();
        this.fetchWeatherForProfile();
        this.updateUI();
    }

    deleteProfile() {
        if (!confirm('Are you sure? This will permanently delete all your data.')) return;
        this.profile = null;
        this.healthChecks = [];
        localStorage.removeItem('swasthanet_profile');
        localStorage.removeItem('swasthanet_checks');
        localStorage.removeItem('swasthanet_disclaimer');
        this.elements.editProfileModal.classList.remove('active');
        this.showAppropriateScreen();
        this.updateUI();
    }

    /**
     * HEALTH CHECK SUBMISSION
     */
    async submitHealthCheck() {
        if (!this.profile) return;

        const today = new Date().toDateString();
        const existing = this.healthChecks.find(h => new Date(h.date).toDateString() === today);

        if (existing) {
            if (!confirm('Replace today\'s health check?')) return;
            this.healthChecks = this.healthChecks.filter(h => new Date(h.date).toDateString() !== today);
        }

        const healthCheck = {
            date: new Date().toISOString(),
            sleepDuration: parseFloat(document.getElementById('sleepDuration').value),
            fatigueLevel: parseInt(document.getElementById('fatigueLevel').value),
            exertionLevel: document.getElementById('exertionLevel').value,
            stressLevel: parseInt(document.getElementById('stressLevel').value),
            symptoms: document.getElementById('symptoms').value,
        };

        this.healthChecks.push(healthCheck);
        this.healthChecks = this.healthChecks.filter(h => new Date(h.date).getTime() > (Date.now() - 90 * 24 * 60 * 60 * 1000));

        this.saveToStorage();
        this.baseline = aiEngine.calculateBaseline(this.healthChecks);
        this.updateRiskAssessment();
        this.updateUI();
        this.resetHealthCheckForm();

        const symptomAnalysis = aiEngine.analyzeSymptoms(healthCheck.symptoms);
        this.lastSymptomAnalysis = symptomAnalysis;

        if (symptomAnalysis) {
            const seasonalAdvice = this.currentWeather ? aiEngine.getSeasonalAdvice(this.currentWeather.temp, this.currentWeather.code) : null;
            this.showProbableCauses(symptomAnalysis, seasonalAdvice);
        } else {
            this.hideProbableCauses();
        }

        alert('Health check saved!');
    }

    showProbableCauses(analysis, seasonalAdvice = null) {
        let resultContainer = document.getElementById('probableCausesSection');
        if (!resultContainer) {
            const guidanceSection = document.getElementById('guidanceSection');
            resultContainer = document.createElement('div');
            resultContainer.id = 'probableCausesSection';
            resultContainer.className = 'section probable-causes-card';
            guidanceSection.parentNode.insertBefore(resultContainer, guidanceSection);
        }

        let causesHtml = '';
        analysis.probableCauses.forEach(cause => {
            const urgencyBadge = cause.urgency === 'high' ? '<span class="urgency-badge high">⚠️ High Risk</span>' :
                cause.urgency === 'medium' ? '<span class="urgency-badge medium">⚠️ Moderate</span>' : '';

            const barWidth = Math.max(10, cause.probability);
            const colorClass = cause.probability > 75 ? 'high-prob' : cause.probability > 45 ? 'med-prob' : 'low-prob';
            const reasonText = cause.matchedSymptoms ? `Matches: ${cause.matchedSymptoms.join(', ')}` : '';

            let adviceHtml = (cause.advice || []).length > 0 ? `
                <div class="cause-advice">
                    <strong>Recommended Precautions:</strong>
                    <ul>
                        ${cause.advice.map(item => `<li>${item}</li>`).join('')}
                        <li class="doctor-alert"><strong>⚠️ Always consult a doctor for proper diagnosis.</strong></li>
                    </ul>
                </div>
            ` : '';

            let dietItems = cause.diet || [];
            let seasonalItems = seasonalAdvice?.diet || [];
            let dietHtml = (dietItems.length > 0 || seasonalItems.length > 0) ? `
                <div class="swastha-aahar-card">
                    <div class="aahar-title">🥗 Swastha Aahar (Diet)</div>
                    <ul>
                        ${dietItems.map(item => `<li>${item}</li>`).join('')}
                        ${seasonalItems.length > 0 ? `<li class="seasonal-tip">☀️ <strong>Weather Tip:</strong> ${seasonalItems[0]}</li>` : ''}
                    </ul>
                </div>
            ` : '';

            causesHtml += `
                <div class="cause-item">
                    <div class="cause-header">
                        <div class="cause-title-col">
                            <div class="cause-title-row">
                                <span class="cause-name">${cause.condition}</span>
                                ${urgencyBadge}
                            </div>
                            <span class="cause-reason">${reasonText}</span>
                        </div>
                        <span class="cause-score">${cause.probability}% match</span>
                    </div>
                    <div class="prob-bar-bg">
                        <div class="prob-bar-fill ${colorClass}" style="width: ${barWidth}%"></div>
                    </div>
                    ${adviceHtml}
                    ${dietHtml}
                </div>
            `;
        });

        resultContainer.innerHTML = `
            <h2>Probable Causes (AI Analysis)</h2>
            <div class="analysis-content">
                <p><strong>Detected Symptoms:</strong> ${analysis.detectedSymptoms.join(', ')}</p>
                <div class="causes-list">${causesHtml}</div>
                <small class="ai-disclaimer">Important: This is an AI-generated assessment for awareness only. It is NOT a medical diagnosis.</small>
            </div>
        `;
        resultContainer.style.display = 'block';
    }

    hideProbableCauses() {
        const el = document.getElementById('probableCausesSection');
        if (el) el.style.display = 'none';
    }

    resetHealthCheckForm() {
        document.getElementById('sleepDuration').value = 7;
        document.getElementById('fatigueLevel').value = 5;
        document.getElementById('exertionLevel').value = 'medium';
        document.getElementById('stressLevel').value = 5;
        document.getElementById('symptoms').value = '';
        document.getElementById('sleepValue').textContent = '7h';
        document.getElementById('fatigueValue').textContent = '5';
        document.getElementById('stressValue').textContent = '5';
    }

    /**
     * AI RISK ASSESSMENT
     */
    updateRiskAssessment() {
        if (!this.profile || this.healthChecks.length === 0) return;

        const deviationData = aiEngine.calculateDeviationScore(this.profile, this.baseline, this.healthChecks);
        const riskClassification = aiEngine.classifyRisk(this.profile, this.baseline, this.healthChecks, deviationData);
        const guidance = aiEngine.generateGuidance(this.profile, riskClassification, this.healthChecks, deviationData);

        if (this.currentWeather) {
            const envAlerts = aiEngine.analyzeEnvironmentalRisk(this.profile, this.currentWeather);
            envAlerts.forEach(alert => {
                guidance.unshift({
                    category: 'Environmental Alert',
                    priority: alert.level,
                    suggestions: [alert.message]
                });
            });
        }

        this.currentRiskAssessment = { classification: riskClassification, guidance, timestamp: Date.now() };

        if (typeof notificationService !== 'undefined' && riskClassification.numericLevel >= 4) {
            notificationService.sendHighRiskAlert();
        }
    }

    /**
     * UPDATE UI
     */
    updateUI() {
        if (!this.profile) return;

        this.updateSidebarStats();

        const profileNameEl = document.getElementById('profileName');
        if (profileNameEl) {
            profileNameEl.textContent = `${this.profile.age}y, ${this.profile.sex === 'male' ? '♂️' : '♀️'}, ${this.profile.locationType}`;
        }

        const contextEl = document.getElementById('profileContext');
        if (contextEl) contextEl.textContent = this.getContextLabel();

        this.updateRiskCard();
        this.updateBaselineStatus();
        this.updateGuidanceSection();
        this.updateHistoryList();
        this.updateHealthSummary();
        this.renderAllCharts();

        if (this.currentWeather) {
            this.updateWeatherWidget(this.currentWeather);
        }
    }

    updateHealthSummary() {
        const summaryEl = document.getElementById('healthSummaryText');
        if (!summaryEl) return;

        if (this.healthChecks.length === 0) {
            summaryEl.textContent = "Start your health check to see your summary!";
            return;
        }

        const latest = this.healthChecks[this.healthChecks.length - 1];
        const prev = this.healthChecks[this.healthChecks.length - 2];
        let summaryParts = [];

        if (prev) {
            if (latest.fatigueLevel > prev.fatigueLevel) summaryParts.push("🏮 You feel more tired than yesterday.");
            else if (latest.fatigueLevel < prev.fatigueLevel) summaryParts.push("🌟 Your energy is better than yesterday!");
            else summaryParts.push("⚖️ Your energy is steady.");
        }

        if (latest.sleepDuration < 6) summaryParts.push("😴 You slept less than 6 hours. Try to get more rest.");
        else if (latest.sleepDuration >= 8) summaryParts.push("✅ You got a good amount of sleep!");

        if (this.currentWeather) {
            if (this.currentWeather.aqi > 100) summaryParts.push("😷 Watch out: The air outside is a bit dusty/polluted today.");
            if (this.currentWeather.temp > 38) summaryParts.push("🔥 Caution: It's very hot outside. Drink lots of water.");
            if (this.currentWeather.temp < 15) summaryParts.push("❄️ It's cold outside. Keep yourself warm.");
        }

        summaryEl.innerHTML = summaryParts.length > 0 ? summaryParts.join('<br>') : "Everything looks normal today. Keep it up!";
    }

    getContextLabel() {
        const { occupation, locationType, age } = this.profile;
        if (age >= 65) return '👴 Elderly - Focus on Stability';
        if (locationType === 'rural' && (occupation === 'farmer' || occupation === 'laborer')) return '🌾 Rural Worker - Monitoring Exertion';
        if (locationType === 'urban') return '🏙️ Urban - Managing Stress & Fatigue';
        return '👤 Standard Wellness';
    }

    updateRiskCard() {
        const riskCard = document.getElementById('riskSummary');
        if (!riskCard || !this.currentRiskAssessment) return;

        const c = this.currentRiskAssessment.classification;
        const badgeClass = `risk-${c.level}`;
        const riskEmoji = c.level === 'low' ? '✅' : c.level === 'moderate' ? '⚠️' : '🔴';

        riskCard.innerHTML = `
            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 16px;">
                <span style="font-size: 24px;">${riskEmoji}</span>
                <div>
                    <strong style="font-size: 18px;">${c.level.toUpperCase()} RISK</strong>
                    <span class="risk-badge ${badgeClass}" style="margin-left: 8px;">${Math.round(c.confidence)}% confidence</span>
                </div>
            </div>
            <div style="background: var(--color-bg); padding: 12px; border-radius: 6px; margin-bottom: 12px;">
                <strong>Baseline established:</strong> ${c.baselineEstablished ? 'Yes' : 'In Progress'} 
                <br><strong>Status:</strong> Based on ${this.healthChecks.length} entries
            </div>
        `;

        if (c.riskFactors.length > 0) {
            riskCard.innerHTML += `<div style="margin-bottom: 12px;"><strong style="color: var(--color-danger);">⚡ Attention Needed:</strong><ul style="margin-left: 20px; margin-top: 6px;">${c.riskFactors.map(f => `<li>${f}</li>`).join('')}</ul></div>`;
        }

        const date = new Date();
        document.getElementById('lastUpdateTime').textContent = `Last update: Today, ${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`;
    }

    updateBaselineStatus() {
        const el = document.getElementById('baselineText');
        if (!el) return;
        el.textContent = this.baseline ? `✓ Personal baseline active using ${this.baseline.dataPoints} days of data.` : `Building your baseline (${Math.max(0, 5 - this.healthChecks.length)} more days needed)`;
    }

    updateGuidanceSection() {
        const section = document.getElementById('guidanceContent');
        if (!section || !this.currentRiskAssessment) return;

        section.innerHTML = this.currentRiskAssessment.guidance.map(g => `
            <div class="guidance-item">
                <h4 style="color: ${g.priority === 'high' ? '#dc2626' : g.priority === 'positive' ? '#10b981' : '#f59e0b'};">
                    ${g.category} ${g.priority === 'high' ? '⚡' : ''}
                </h4>
                <ul style="margin-left: 20px;">${g.suggestions.map(s => `<li>${s}</li>`).join('')}</ul>
            </div>
        `).join('');
    }

    updateHistoryList() {
        const list = document.getElementById('historyList');
        if (!list) return;
        if (this.healthChecks.length === 0) {
            list.innerHTML = '<p class="empty-state">No history recorded yet.</p>';
            return;
        }

        list.innerHTML = [...this.healthChecks].reverse().slice(0, 10).map(check => `
            <div class="history-item">
                <div class="history-item-date">${new Date(check.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
                <div class="history-item-details">
                    <strong>Sleep:</strong> ${check.sleepDuration}h | <strong>Fatigue:</strong> ${check.fatigueLevel}/10
                    ${check.symptoms ? '<br><strong>Notes:</strong> ' + check.symptoms : ''}
                </div>
            </div>
        `).join('');
    }

    /**
     * CHARTS
     */
    renderAllCharts() {
        this.renderFatigueChart();
        this.renderSleepChart();
        this.renderRecoveryChart();
    }

    renderChartForTab(tabId) {
        if (tabId === 'fatigueTab') this.renderFatigueChart();
        if (tabId === 'sleepTab') this.renderSleepChart();
        if (tabId === 'recoveryTab') this.renderRecoveryChart();
    }

    renderFatigueChart() {
        const canvas = document.getElementById('fatigueCanvas');
        if (!canvas || this.healthChecks.length === 0) return;
        this.drawLineChart(canvas.getContext('2d'), canvas, this.healthChecks.slice(-14).map(h => h.fatigueLevel), 'Fatigue Trend', '#ef4444', 1, 10);
    }

    renderSleepChart() {
        const canvas = document.getElementById('sleepCanvas');
        if (!canvas || this.healthChecks.length === 0) return;
        this.drawLineChart(canvas.getContext('2d'), canvas, this.healthChecks.slice(-14).map(h => h.sleepDuration), 'Sleep Trend (Hours)', '#3b82f6', 0, 12);
    }

    renderRecoveryChart() {
        const canvas = document.getElementById('recoveryCanvas');
        if (!canvas || this.healthChecks.length === 0) return;
        const ctx = canvas.getContext('2d');
        const recent = this.healthChecks.slice(-14);
        const exertion = recent.map(h => ({ low: 1, medium: 2, high: 3 }[h.exertionLevel] || 2));
        const recovery = recent.map(h => Math.min(3, h.sleepDuration / 2.67));
        this.drawDualLineChart(ctx, canvas, exertion, recovery, 'Exertion', 'Recovery', '#f59e0b', '#10b981', 1, 3);
    }

    drawLineChart(ctx, canvas, data, label, color, minY, maxY) {
        const w = canvas.width, h = canvas.height;
        const paddingLeft = 40, paddingBottom = 30, paddingTop = 25, paddingRight = 20;
        const chartW = w - paddingLeft - paddingRight;
        const chartH = h - paddingTop - paddingBottom;

        ctx.clearRect(0, 0, w, h);

        // Draw Y-Axis labels and ticks
        ctx.strokeStyle = '#e2e8f0';
        ctx.fillStyle = '#64748b';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'right';
        ctx.lineWidth = 1;

        const steps = 4;
        for (let i = 0; i <= steps; i++) {
            const val = minY + (i / steps) * (maxY - minY);
            const y = (paddingTop + chartH) - (i / steps) * chartH;
            ctx.beginPath();
            ctx.moveTo(paddingLeft, y);
            ctx.lineTo(w - paddingRight, y);
            ctx.stroke();
            ctx.fillText(Math.round(val), paddingLeft - 8, y + 3);
        }

        if (data.length === 0) return;

        const range = maxY - minY || 1;

        // Draw Line
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.beginPath();

        data.forEach((v, i) => {
            const x = paddingLeft + (i / (data.length - 1 || 1)) * chartW;
            const y = (paddingTop + chartH) - ((v - minY) / range) * chartH;

            if (data.length === 1) {
                // Do nothing here, handled by points
            } else {
                i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            }
        });
        if (data.length > 1) ctx.stroke();

        // Points
        data.forEach((v, i) => {
            const posX = data.length === 1 ? paddingLeft + chartW / 2 : paddingLeft + (i / (data.length - 1 || 1)) * chartW;
            const y = (paddingTop + chartH) - ((v - minY) / range) * chartH;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(posX, y, 3, 0, Math.PI * 2);
            ctx.fill();
        });

        // Title
        ctx.fillStyle = '#111827';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, w / 2, 12);
    }

    drawDualLineChart(ctx, canvas, d1, d2, l1, l2, c1, c2, minY, maxY) {
        const w = canvas.width, h = canvas.height;
        const paddingLeft = 40, paddingBottom = 30, paddingTop = 25, paddingRight = 20;
        const chartW = w - paddingLeft - paddingRight;
        const chartH = h - paddingTop - paddingBottom;

        ctx.clearRect(0, 0, w, h);

        // Grid / Y-Axis
        ctx.strokeStyle = '#e2e8f0';
        ctx.fillStyle = '#64748b';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'right';
        for (let i = 0; i <= 2; i++) {
            const y = (paddingTop + chartH) - (i / 2) * chartH;
            const val = minY + (i / 2) * (maxY - minY);
            ctx.beginPath(); ctx.moveTo(paddingLeft, y); ctx.lineTo(w - paddingRight, y); ctx.stroke();
            ctx.fillText(val.toFixed(1), paddingLeft - 8, y + 3);
        }

        const range = maxY - minY || 1;
        const draw = (data, color) => {
            if (data.length === 0) return;
            ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath();
            data.forEach((v, i) => {
                const x = paddingLeft + (i / (data.length - 1 || 1)) * chartW;
                const y = (paddingTop + chartH) - ((v - minY) / range) * chartH;
                if (data.length === 1) {
                    ctx.arc(w / 2, y, 3, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
                } else {
                    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
                }
            });
            if (data.length > 1) ctx.stroke();
        };
        draw(d1, c1); draw(d2, c2);

        ctx.fillStyle = '#111827'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`${l1} vs ${l2}`, w / 2, 12);
    }

    /**
     * SIDEBAR ACTIONS
     */
    resetAppData() {
        if (!confirm('Reset all health history? Profile will be kept.')) return;
        this.healthChecks = []; this.saveToStorage(); this.updateUI();
    }

    exportData() {
        const blob = new Blob([JSON.stringify({ profile: this.profile, checks: this.healthChecks })], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'swasthanet_backup.json'; a.click();
    }

    showAboutInfo() { alert('🏥 SwasthaNet v1.1\nPersonal Health & Environmental Intelligence.\nBuilt for accessible health tracking.'); }
    showDisclaimerAgain() { alert('⚠️ Disclaimer: Not a medical tool. Consult a doctor for any health concerns.'); }
    showHelpInfo() { alert('How to use:\n1. Update profile\n2. Log daily health\n3. Check risk status and environmental alerts.'); }

    updateSidebarStats() {
        if (!this.profile) return;

        const uniqueDays = new Set(this.healthChecks.map(h => new Date(h.date).toDateString())).size;
        document.getElementById('totalChecks').textContent = this.healthChecks.length;
        document.getElementById('dayTracked').textContent = uniqueDays;
        document.getElementById('baselineStatusSidebar').textContent = this.baseline ? '✓ Active' : (this.healthChecks.length > 0 ? `${5 - this.healthChecks.length} left` : 'Pending');

        document.getElementById('profileInitial').textContent = this.profile.age.toString().charAt(0);
        document.getElementById('sidebarProfileName').textContent = `Age ${this.profile.age}`;
        document.getElementById('sidebarProfileAge').textContent = `${this.profile.sex === 'male' ? '♂️' : '♀️'} ${this.profile.locationType} • ${this.profile.occupation}`;
    }

    /**
     * FULLSCREEN CHART HANDLING
     */
    openFullscreenChart(chartType) {
        if (this.healthChecks.length === 0) return;

        const titles = {
            fatigue: 'Fatigue Level Trend (Last 30 Days)',
            sleep: 'Sleep Duration Pattern (Last 30 Days)',
            recovery: 'System Recovery Balance (Last 30 Days)'
        };

        this.elements.fullscreenChartTitle.textContent = titles[chartType];
        this.elements.fullscreenChartModal.classList.add('active');

        // Render the specific chart on the large canvas
        const ctx = this.elements.fullscreenCanvas.getContext('2d');
        const data = this.healthChecks.slice(-30);

        // Clear previous stats
        this.elements.chartStats.innerHTML = '';

        if (chartType === 'fatigue') {
            const values = data.map(h => h.fatigueLevel);
            const labels = data.map(h => new Date(h.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }));
            this.drawDetailedChart(ctx, labels, values, 'Fatigue Level', '#ef4444', 1, 10); // FIXED SCALE
            this.addChartStat('Average Fatigue', (values.reduce((a, b) => a + b, 0) / values.length).toFixed(1));
            this.addChartStat('Peak Fatigue', Math.max(...values));
        } else if (chartType === 'sleep') {
            const values = data.map(h => h.sleepDuration);
            const labels = data.map(h => new Date(h.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }));
            this.drawDetailedChart(ctx, labels, values, 'Sleep Hours', '#3b82f6', 0, 12); // FIXED SCALE
            this.addChartStat('Average Sleep', (values.reduce((a, b) => a + b, 0) / values.length).toFixed(1) + 'h');
            this.addChartStat('Minimum Sleep', Math.min(...values) + 'h');
        } else if (chartType === 'recovery') {
            const values = data.map((h, i) => {
                const dayExertion = (h.exertionLevel === 'high' ? 3 : (h.exertionLevel === 'medium' ? 2 : 1));
                const historyUpToDay = data.slice(0, i + 1);
                return aiEngine._calculateRecoveryBalance(dayExertion, h.sleepDuration, historyUpToDay) * 10;
            });
            const labels = data.map(h => new Date(h.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }));
            this.drawDetailedChart(ctx, labels, values, 'Recovery Score', '#10b981', -10, 10); // FIXED SCALE
            this.addChartStat('System Stress', values.filter(v => v > 0).length + ' days');
            this.addChartStat('Recovery Zone', values.filter(v => v <= 0).length + ' days');
        }
    }

    addChartStat(label, value) {
        const div = document.createElement('div');
        div.className = 'stat-item';
        div.innerHTML = `<span class="stat-label">${label}:</span> <span class="stat-value">${value}</span>`;
        this.elements.chartStats.appendChild(div);
    }

    closeFullscreenChart() {
        this.elements.fullscreenChartModal.classList.remove('active');
    }

    drawDetailedChart(ctx, labels, data, label, color, minY, maxY) {
        const w = this.elements.fullscreenCanvas.width;
        const h = this.elements.fullscreenCanvas.height;
        ctx.clearRect(0, 0, w, h);

        const paddingL = 60, paddingB = 80, paddingT = 60, paddingR = 40;
        const chartW = w - paddingL - paddingR;
        const chartH = h - paddingT - paddingB;

        const min = minY;
        const max = maxY;
        const range = max - min;

        // Grid & Y-Axis labels
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        ctx.fillStyle = '#64748b';
        ctx.font = '14px Helvetica, sans-serif';
        ctx.textAlign = 'right';

        const steps = 5;
        for (let i = 0; i <= steps; i++) {
            const val = min + (i / steps) * range;
            const y = (paddingT + chartH) - (i / steps) * chartH;
            ctx.beginPath();
            ctx.moveTo(paddingL, y);
            ctx.lineTo(w - paddingR, y);
            ctx.stroke();
            ctx.fillText(val.toFixed(0), paddingL - 15, y + 5);
        }

        // Draw Axis Spines (Mathematical frame)
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(paddingL, paddingT);
        ctx.lineTo(paddingL, paddingT + chartH); // Y-Axis
        ctx.lineTo(w - paddingR, paddingT + chartH); // X-Axis
        ctx.stroke();

        if (data.length === 0) return;

        // Draw Line
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 4;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        data.forEach((val, i) => {
            const x = data.length === 1 ? paddingL + chartW / 2 : paddingL + (i / (data.length - 1)) * chartW;
            const y = (paddingT + chartH) - ((val - min) / range) * chartH;

            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        if (data.length > 1) ctx.stroke();

        // Points
        data.forEach((val, i) => {
            const x = data.length === 1 ? paddingL + chartW / 2 : paddingL + (i / (data.length - 1)) * chartW;
            const y = (paddingT + chartH) - ((val - min) / range) * chartH;
            ctx.fillStyle = 'white';
            ctx.strokeStyle = color;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(x, y, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        });

        // X-Axis Labels (Dates)
        ctx.fillStyle = '#475569';
        ctx.font = 'bold 13px Helvetica, sans-serif';
        ctx.textAlign = 'center';
        labels.forEach((l, i) => {
            const showEvery = Math.ceil(labels.length / 10);
            if (i % showEvery === 0 || i === labels.length - 1) {
                const x = data.length === 1 ? paddingL + chartW / 2 : paddingL + (i / (labels.length - 1)) * chartW;
                ctx.save();
                ctx.translate(x, paddingT + chartH + 25);
                ctx.rotate(-Math.PI / 6);
                ctx.fillText(l, 0, 0);
                ctx.restore();
            }
        });

        // Title
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 18px Helvetica, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, w / 2, 35);
    }
}

document.addEventListener('DOMContentLoaded', () => { window.app = new SwasthaNetApp(); });
