/**
 * SWASTHANET AI ENGINE
 * 
 * This module implements the core AI inference logic for health risk assessment.
 * Key features:
 * - Personal baseline creation (5-7 days of data)
 * - Trend analysis and pattern detection
 * - Multi-factor deviation scoring
 * - Context-aware risk inference (NOT rule-based)
 * - Human-readable explanations
 * - Rural-specific agricultural & environmental monitoring (NO APIs)
 */

class AIEngine {
    constructor() {
        this.MIN_BASELINE_DAYS = 5;
        this.BASELINE_IDEAL_DAYS = 7;
        this.TREND_WINDOW = 7; // Last 7 days for trend

        // Initialize rural database (static, no API needed)
        this.initializeRuralDatabase();

        // Initialize Symptom Knowledge Graph
        this.initializeSymptomDatabase();
    }

    /**
     * ADVANCED AI: Symptom Pattern Recognition & Probabilistic Inference
     */
    initializeSymptomDatabase() {
        // 1. Synonym Mapping (NLP-Lite)
        this.symptomSynonyms = {
            'headache': ['head hurting', 'migraine', 'head pain', 'throbbing head'],
            'fever': ['high temp', 'temperature', 'hot', 'shivering', 'chills', 'feverish'],
            'cough': ['coughing', 'sore throat', 'throat pain', 'dry throat', 'hacking'],
            'fatigue': ['tired', 'exhausted', 'drained', 'weak', 'lethargic', 'sleepy'],
            'nausea': ['vomiting', 'sick', 'queasy', 'stomach upset', 'throw up', 'puke'],
            'dehydration': ['thirsty', 'dry mouth', 'dizzy', 'dark urine', 'giddiness'],
            'joint pain': ['knees hurting', 'back pain', 'stiff', 'aching joints', 'body pain', 'arthritic'],
            'breathlessness': ['short of breath', 'cant breathe', 'gasping', 'asthma', 'wheezing'],
            'anxiety': ['nervous', 'panic', 'scared', 'heart racing', 'palpitations'],
            'stomach pain': ['stomach ache', 'abdomen pain', 'tummy hurt', 'belly pain', 'cramps'],
            'rash': ['red spots', 'itching', 'skin rash', 'redness', 'hives'],
            'sweating': ['excessive sweat', 'perspiration', 'night sweats'],
            'pale': ['pale skin', 'white face', 'anemic'],
            'mood changes': ['depressed', 'sad', 'irritated', 'moody'],

            // New Synonyms for Expanded Graph
            'runny nose': ['cold', 'stuffy nose', 'blocked nose', 'congestion'],
            'sneezing': ['sneeze', 'allergy'],
            'chest pain': ['chest tight', 'heaviness', 'heart hurts'],
            'heartburn': ['acidity', 'gas', 'burning chest', 'reflux', 'sour taste'],
            'diarrhea': ['loose motion', 'loose stools', 'upset stomach'],
            'constipation': ['cant poop', 'hard stool', 'stomach tight', 'no motion', 'blocked'],
            'indigestion': ['bloating', 'heavy stomach', 'burping', 'uneasy'],
            'fungal infection': ['ringworm', 'itchy round patch', 'khujli', 'dad'],
            'eczema': ['dry skin', 'itchy skin', 'red patch'],
            'red eyes': ['pink eye', 'eye pain', 'burning eyes'],
            'watery eyes': ['tearing', 'crying'],
            'blurred vision': ['cant see clear', 'vision problem', 'blurry'],
            'frequent urination': ['peeing a lot', 'toilet often'],
            'excessive thirst': ['always thirsty', 'drinking lot of water'],
            'pain swallowing': ['throat hurts', 'cant swallow'],
            'swelling': ['puffy', 'swollen', 'inflammation']
        };

        // 2. Probabilistic Knowledge Graph
        // Maps Condition -> { Symptoms, BaseProbability, Urgency, Advice }
        this.conditionGraph = {
            // --- COMMON INFECTIONS ---
            'Common Cold / Rhinitis': {
                symptoms: { 'cough': 0.6, 'runny nose': 0.9, 'sneezing': 0.8, 'sore throat': 0.7, 'fatigue': 0.4 },
                baseProbability: 0.15,
                urgency: 'low',
                advice: ['Steam inhalation twice daily', 'Drink warm fluids (water, soup)', 'Rest and avoid cold exposure', 'Monitor temperature'],
                diet: ['Chicken/Veg Soup', 'Ginger Tea', 'Garlic', 'Warm Water']
            },
            'Throat Infection': {
                symptoms: { 'sore throat': 0.9, 'fever': 0.6, 'pain swallowing': 0.9, 'cough': 0.5 },
                baseProbability: 0.1,
                urgency: 'medium',
                advice: ['Salt water gargle every 4 hours', 'Avoid cold or sour foods', 'Stay hydrated', 'If fever persists > 2 days, see a doctor'],
                diet: ['Warm Turmeric Milk', 'Honey Ginger Tea', 'Soft Khichdi', 'Avoid Curd/Yogurt at night']
            },
            'Conjunctivitis (Eye Flu)': {
                symptoms: { 'red eyes': 0.9, 'eye pain': 0.8, 'watery eyes': 0.7, 'itching': 0.6 },
                baseProbability: 0.05,
                urgency: 'medium',
                advice: ['Isolate to prevent spread', 'Do not touch or rub eyes', 'Use dark glasses', 'Wash hands frequently']
            },

            // --- STOMACH & DIGESTION ---
            'Acid Reflux / Gastritis': {
                symptoms: { 'stomach pain': 0.6, 'heartburn': 0.9, 'nausea': 0.5, 'chest pain': 0.4, 'bloating': 0.7 },
                baseProbability: 0.1,
                urgency: 'low',
                advice: ['Avoid spicy and oily food', 'Do not lie down immediately after eating', 'Eat smaller, frequent meals', 'Drink cold milk for temporary relief'],
                diet: ['Cold Milk', 'Banana', 'Oatmeal', 'Avoid Chillies']
            },
            'Food Poisoning': {
                symptoms: { 'stomach pain': 0.8, 'vomiting': 0.9, 'diarrhea': 0.9, 'nausea': 0.8, 'fever': 0.5 },
                baseProbability: 0.05,
                urgency: 'medium',
                advice: ['Drink ORS (Oral Rehydration Solution)', 'Avoid solid food for a few hours', 'Rest completely', 'Seek medical help if dehydration occurs'],
                diet: ['ORS', 'Khichdi (Moong Dal)', 'Avoid Dairy', 'Clear Soup']
            },
            'Constipation': {
                symptoms: { 'constipation': 0.9, 'stomach pain': 0.6, 'bloating': 0.7, 'hard stool': 0.9, 'nausea': 0.3 },
                baseProbability: 0.1,
                urgency: 'low',
                advice: ['Increase fiber intake specifically', 'Hydrate aggressively (3L+ water)', 'Try warm water with lemon in the morning', 'Use Indian toilet position if possible'],
                diet: ['Papaya', 'Oats', 'Green Leafy Vegetables', 'Warm Water', 'Isabgol (Psyllium Husk)']
            },
            'Indigestion / Gas': {
                symptoms: { 'indigestion': 0.9, 'bloating': 0.8, 'stomach pain': 0.5, 'heartburn': 0.6, 'burping': 0.8 },
                baseProbability: 0.15,
                urgency: 'low',
                advice: ['Walk for 15 mins after meals', 'Eat slowly and chew food well', 'Avoid carbonated drinks', 'Try Ajwain (Carom seeds) and warm water'],
                diet: ['Ajwain Water', 'Curd rice', 'Ginger Tea', 'Avoid Fried Food']
            },

            // --- CHRONIC / LIFESTYLE ---
            'Allergy (Dust/Pollen)': {
                symptoms: { 'sneezing': 0.9, 'runny nose': 0.7, 'itching': 0.7, 'red eyes': 0.6, 'cough': 0.4 },
                baseProbability: 0.1,
                urgency: 'low',
                advice: ['Identify and avoid triggers (dust, pollen)', 'Wear a mask when outdoors', 'Wash face and hands after exposure', 'Keep windows closed during high pollen times'],
                diet: ['Ginger/Tulsi Tea', 'Citrus Fruits', 'Warm Water', 'Avoid Cold Drinks']
            },
            'Hypertension Warning': {
                symptoms: { 'headache': 0.6, 'dizzy': 0.7, 'blurred vision': 0.8, 'chest pain': 0.6, 'palpitations': 0.7 },
                baseProbability: 0.05,
                urgency: 'high',
                advice: ['Check blood pressure immediately', 'Reduce salt intake', 'Try to relax and sit calmly', 'Consult a doctor urgently'],
                diet: ['Low Salt', 'Banana', 'Garlic', 'Beetroot Juice']
            },
            'Diabetes Warning': {
                symptoms: { 'frequent urination': 0.9, 'excessive thirst': 0.9, 'fatigue': 0.6, 'blurred vision': 0.5, 'weight loss': 0.7 },
                baseProbability: 0.05,
                urgency: 'medium',
                advice: ['Check blood sugar levels', 'Avoid sugar and refined carbs', 'Maintain a regular eating schedule', 'Consult a doctor for testing'],
                diet: ['Bitter Gourd (Karela)', 'Methi Seeds', 'Jamun', 'Whole Grains']
            },
            'Arthritis': {
                symptoms: { 'joint pain': 0.9, 'stiff': 0.8, 'swelling': 0.7, 'pain moving': 0.8 },
                baseProbability: 0.05,
                urgency: 'medium',
                advice: ['Gentle movement/exercise', 'Warm compress/fomentation', 'Avoid cold environments', 'Maintain healthy weight to reduce joint stress']
            },

            // --- CRITICAL / SEASONAL ---
            'Tuberculosis (TB)': {
                symptoms: { 'cough': 0.8, 'weight loss': 0.8, 'night sweats': 0.9, 'fever': 0.6, 'chest pain': 0.5 },
                baseProbability: 0.01,
                urgency: 'high',
                advice: ['Immediate medical consultation required', 'Cover mouth when coughing', 'Isolate from family members', 'Wear a mask']
            },
            'Pneumonia': {
                symptoms: { 'cough': 0.8, 'fever': 0.8, 'breathlessness': 0.9, 'chest pain': 0.7, 'chills': 0.6 },
                baseProbability: 0.02,
                urgency: 'high',
                advice: ['Seek emergency medical help', 'Do not ignore breathing difficulty', 'Rest in an upright position', 'Keep warm']
            },

            // --- EXISTING CORE ENTRIES ---
            'Dehydration': {
                symptoms: { 'headache': 0.6, 'fatigue': 0.7, 'dehydration': 0.9, 'nausea': 0.4, 'dry mouth': 0.8 },
                baseProbability: 0.15,
                urgency: 'low',
                advice: ['Drink plenty of water immediately', 'Sip electrolyte drinks or coconut water', 'Rest in a cool, shaded place', 'Avoid sugary sodas'],
                diet: ['Coconut Water', 'Buttermilk (Chaas)', 'Watermelon', 'Cucumber']
            },
            'Viral Fever / Flu': {
                symptoms: { 'fever': 0.9, 'body pain': 0.7, 'fatigue': 0.8, 'cough': 0.5, 'headache': 0.6, 'chills': 0.7 },
                baseProbability: 0.1,
                urgency: 'medium',
                advice: ['Complete rest is essential', 'Stay hydrated', 'Sponge with lukewarm water if fever is high', 'Monitor temperature regularly'],
                diet: ['Hot Soup', 'Khichdi', 'Boiled Eggs', 'Vitamin C Fruits (Orange/Mosambi)']
            },
            'Migraine': {
                symptoms: { 'headache': 0.95, 'nausea': 0.7, 'fatigue': 0.4, 'light sensitivity': 0.8 },
                baseProbability: 0.05,
                urgency: 'medium',
                advice: ['Rest in a dark, quiet room', 'Apply cold compress to forehead', 'Stay hydrated', 'Avoid known triggers (bright lights, loud sounds)'],
                diet: ['Ginger Tea', 'Magnesium-rich foods (Spinach/Almonds)', 'Avoid Coffee/Cheese/Chocolate']
            },
            'Heat Exhaustion': {
                symptoms: { 'fever': 0.5, 'fatigue': 0.9, 'dehydration': 0.9, 'nausea': 0.6, 'headache': 0.7, 'dizzy': 0.8 },
                baseProbability: 0.05,
                urgency: 'high',
                advice: ['Move to a cool place immediately', 'Loosen tight clothing', 'Sip cool water (not ice cold)', 'Apply cool wet cloths to body'],
                diet: ['Electroytes (ORS)', 'Fresh Lime Water', 'Avoid Tea/Coffee', 'Juicy Fruits']
            },
            'Fungal Infection / Ringworm': {
                symptoms: { 'rash': 0.8, 'itching': 0.9, 'fungal infection': 0.9, 'red patch': 0.8, 'sweating': 0.6 },
                baseProbability: 0.05,
                urgency: 'low',
                advice: ['Keep area dry and clean', 'Do not share towels or clothes', 'Wear loose cotton clothes', 'Use antifungal powder/cream'],
                diet: ['Avoid Sugar/Sweets', 'Probiotics (Curd/Kimchi)', 'Garlic', 'Turmeric']
            },
            'Dengue (Vector Borne)': {
                symptoms: { 'fever': 0.9, 'headache': 0.7, 'joint pain': 0.9, 'body pain': 0.8, 'rash': 0.6, 'nausea': 0.5 },
                baseProbability: 0.02,
                urgency: 'high',
                advice: ['See a doctor immediately (Blood test needed)', 'Drink plenty of water and papaya leaf juice', 'Use mosquito nets', 'Do not take aspirin/ibuprofen'],
                diet: ['Papaya Leaf Juice', 'Kiwi', 'Pomegranate', 'Coconut Water', 'Goat Milk (Traditional)']
            },
            'Malaria': {
                symptoms: { 'fever': 0.9, 'chills': 0.9, 'sweating': 0.8, 'headache': 0.6, 'nausea': 0.5, 'fatigue': 0.8 },
                baseProbability: 0.02,
                urgency: 'high',
                advice: ['Urgent blood test required', 'Use mosquito repellents/nets', 'Complete rest', 'Monitor temperature cycles'],
                diet: ['High Calorie Fluids', 'Glucose Water', 'Soft Rice/Khichdi', 'Avoid Oily Food']
            },
            'Typhoid': {
                symptoms: { 'fever': 0.8, 'stomach pain': 0.7, 'headache': 0.6, 'weak': 0.8, 'loss of appetite': 0.7 },
                baseProbability: 0.02,
                urgency: 'medium',
                advice: ['Drink only boiled or bottled water', 'Eat fully cooked, hot food', 'Avoid street food', 'Complete the full course of prescribed medication'],
                diet: ['Boiled Potato', 'White Rice', 'Yogurt', 'Avoid Fiber/Raw Veggies']
            },
            'Iron Deficiency (Anemia)': {
                symptoms: { 'fatigue': 0.9, 'weak': 0.8, 'dizzy': 0.6, 'pale': 0.7, 'breathlessness': 0.5 },
                baseProbability: 0.05,
                urgency: 'low',
                advice: ['Eat iron-rich foods (spinach, dates, jaggery)', 'Cook in iron vessels', 'Have Vitamin C (lemon/orange) to boost iron absorption', 'Consult doctor for supplements']
            },
            'Vitamin D Deficiency': {
                symptoms: { 'joint pain': 0.7, 'back pain': 0.8, 'fatigue': 0.6, 'weak bones': 0.8, 'mood changes': 0.4 },
                baseProbability: 0.1,
                urgency: 'low',
                advice: ['Get 20 mins of morning sunlight', 'Consume dairy products or fortified foods', 'Consider supplements after consulting doctor', 'Light exercise']
            }
        };
    }

    /**
     * Analyze text input for symptoms and infer probable conditions
     * Uses fuzzy matching and weighted probability scoring
     */
    analyzeSymptoms(symptomsText) {
        if (!symptomsText || symptomsText.trim().length < 3) return null;

        const text = symptomsText.toLowerCase();

        // 1. Extract Symptoms
        const detectedSymptoms = this._matchSymptoms(text);

        if (detectedSymptoms.length === 0) {
            // FALLBACK: Unknown Symptom Logic (Safety Net)
            return {
                detectedSymptoms: [],
                probableCauses: [{
                    condition: 'Unknown Condition',
                    probability: 0,
                    urgency: 'high', // Err on side of caution
                    matchedSymptoms: [],
                    advice: ['Symptom not recognized in our database', 'Please consult a doctor for diagnosis', 'Describe symptoms in more detail'],
                    diet: ['Eat light, home-cooked food only']
                }]
            };
        }

        // 2. Calculate Probabilities
        const probabilities = this._calculateConditionProbabilities(detectedSymptoms);

        // 3. Sort and Filter
        const probableCauses = probabilities
            .filter(p => p.probability > 15) // Lowered threshold for better sensitivity
            .sort((a, b) => b.probability - a.probability)
            .slice(0, 4); // Top 4

        return {
            detectedSymptoms,
            probableCauses
        };
    }

    /**
     * NLP-Lite: Match text against synonyms
     */
    _matchSymptoms(text) {
        const found = new Set();

        // Direct matching
        Object.keys(this.symptomSynonyms).forEach(key => {
            if (text.includes(key)) found.add(key);

            // Synonym matching
            this.symptomSynonyms[key].forEach(synonym => {
                if (text.includes(synonym)) found.add(key);
            });
        });

        // Special case: check for known conditions mentioned directly
        Object.keys(this.conditionGraph).forEach(condition => {
            if (text.includes(condition.toLowerCase())) {
                Object.keys(this.conditionGraph[condition].symptoms).forEach(s => found.add(s));
            }
        });

        return Array.from(found);
    }

    /**
     * Bayesian-like Probability Calculation
     */
    _calculateConditionProbabilities(detectedSymptoms) {
        const results = [];

        Object.entries(this.conditionGraph).forEach(([condition, data]) => {
            let score = 0;
            let maxPossibleScore = 0;
            let matchedCount = 0;
            let matchedSymptomsList = []; // Track which symptoms caused this match

            // Calculate overlap using weights
            Object.entries(data.symptoms).forEach(([symptom, weight]) => {
                maxPossibleScore += weight;
                if (detectedSymptoms.includes(symptom)) {
                    score += weight;
                    matchedCount++;
                    matchedSymptomsList.push(symptom);
                }
            });

            // If no symptoms matched for this condition, skip
            if (matchedCount === 0) return;

            // Boosting for multi-symptom matches (Reinforcement)
            const matchRatio = matchedCount / Object.keys(data.symptoms).length;
            let probability = (score / maxPossibleScore) * 100;

            // Boost if multiple symptoms align with the pattern
            if (matchRatio > 0.4) probability *= 1.3;

            // Normalize
            probability = Math.min(98, probability);

            // Inherit urgency from graph
            const urgency = data.urgency || 'low';

            results.push({
                condition,
                probability: Math.round(probability),
                matchCount: matchedCount,
                urgency: urgency,
                matchedSymptoms: matchedSymptomsList,
                advice: data.advice || [], // Pass advice to the result
                diet: data.diet || [] // Pass diet to the result
            });
        });

        return results;
    }

    /**
     * Initialize rural crop and environmental database
     * Data for major Indian regions - no API calls needed
     */
    initializeRuralDatabase() {
        this.cropDatabase = {
            'andhra pradesh': ['Rice', 'Groundnut', 'Cotton', 'Sugarcane', 'Maize'],
            'tamil nadu': ['Rice', 'Sugarcane', 'Cotton', 'Groundnut', 'Coconut'],
            'karnataka': ['Rice', 'Cotton', 'Sugarcane', 'Groundnut', 'Coffee'],
            'maharashtra': ['Cotton', 'Sugarcane', 'Groundnut', 'Rice', 'Soybean'],
            'punjab': ['Wheat', 'Rice', 'Cotton', 'Maize', 'Barley'],
            'haryana': ['Wheat', 'Rice', 'Cotton', 'Bajra', 'Jowar'],
            'uttar pradesh': ['Wheat', 'Rice', 'Sugarcane', 'Cotton', 'Maize'],
            'madhya pradesh': ['Soybean', 'Wheat', 'Cotton', 'Groundnut', 'Maize'],
            'west bengal': ['Rice', 'Jute', 'Sugarcane', 'Tobacco', 'Tea'],
            'bihar': ['Rice', 'Wheat', 'Maize', 'Sugarcane', 'Lentil'],
            'assam': ['Rice', 'Tea', 'Jute', 'Coconut', 'Tobacco'],
            'gujarat': ['Cotton', 'Groundnut', 'Sugarcane', 'Wheat', 'Maize'],
            'rajasthan': ['Wheat', 'Cotton', 'Groundnut', 'Barley', 'Jowar'],
            'himachal pradesh': ['Apple', 'Wheat', 'Maize', 'Rice', 'Tea'],
            'jammu': ['Rice', 'Wheat', 'Maize', 'Almond', 'Saffron'],
            'kashmir': ['Rice', 'Wheat', 'Saffron', 'Almond', 'Walnut'],
            'default': ['Rice', 'Wheat', 'Cotton', 'Sugarcane', 'Groundnut']
        };

        // Monthly pest & disease patterns for major Indian regions
        this.pestPatterns = {
            'january': { pests: ['Armyworm', 'Jassids'], diseases: ['Leaf spot', 'Powdery mildew'], workload: 'moderate' },
            'february': { pests: ['Armyworm', 'Thrips'], diseases: ['Leaf spot', 'Root rot'], workload: 'moderate' },
            'march': { pests: ['Thrips', 'Shoot borers'], diseases: ['Stem rot', 'Leaf blight'], workload: 'high' },
            'april': { pests: ['Bollworms', 'Shoot borers'], diseases: ['Anthracnose', 'Leaf blight'], workload: 'high' },
            'may': { pests: ['Bollworms', 'Spider mites'], diseases: ['Powdery mildew', 'Stem rot'], workload: 'very-high' },
            'june': { pests: ['Leafhoppers', 'Bollworms'], diseases: ['Leaf blight', 'Root rot'], workload: 'very-high' },
            'july': { pests: ['Leafhoppers', 'Armyworms'], diseases: ['Blast', 'Sheath rot'], workload: 'very-high' },
            'august': { pests: ['Armyworms', 'Spider mites'], diseases: ['Blast', 'Brown spot'], workload: 'very-high' },
            'september': { pests: ['Bollworms', 'Jassids'], diseases: ['Leaf blight', 'Stem rot'], workload: 'high' },
            'october': { pests: ['Armyworm', 'Shoot borers'], diseases: ['Powdery mildew', 'Leaf spot'], workload: 'high' },
            'november': { pests: ['Armyworm', 'Webworm'], diseases: ['Powdery mildew', 'Leaf spot'], workload: 'moderate' },
            'december': { pests: ['Armyworm', 'Jassids'], diseases: ['Leaf spot', 'Root rot'], workload: 'low-moderate' }
        };

        // Climate risk patterns (flood/drought prone seasons)
        this.climateRisks = {
            'flood-prone-months': ['June', 'July', 'August', 'September'], // Monsoon season
            'drought-prone-months': ['March', 'April', 'May'],  // Summer
            'cold-months': ['December', 'January', 'February'],
            'heat-months': ['April', 'May', 'June']
        };

        this.weatherImpactOnHealth = {
            'high-humidity': ['Fatigue', 'Heat stroke risk', 'Fungal infections', 'Respiratory issues'],
            'high-heat': ['Dehydration', 'Heat exhaustion', 'Reduced sleep', 'Increased stress'],
            'high-rainfall': ['Joint pain', 'Respiratory infections', 'Skin issues', 'Reduced activity'],
            'strong-winds': ['Respiratory irritation', 'Eye problems', 'Stress from dust'],
            'cold-weather': ['Arthritis pain', 'Respiratory infections', 'Reduced activity', 'Mood changes']
        };
    }

    /**
     * Calculate personal baseline from initial health check entries
     * Baseline = average of first 5-7 days of consistent data
     * Used as reference point for deviation scoring
     */
    calculateBaseline(healthChecks) {
        if (healthChecks.length < this.MIN_BASELINE_DAYS) {
            return null; // Not enough data yet
        }

        // Use first BASELINE_IDEAL_DAYS or all available if less
        const baselineData = healthChecks.slice(0, this.BASELINE_IDEAL_DAYS);

        return {
            avgFatigue: this._average(baselineData.map(h => h.fatigueLevel)),
            avgSleep: this._average(baselineData.map(h => h.sleepDuration)),
            avgStress: this._average(baselineData.map(h => h.stressLevel)),
            dominantExertionLevel: this._mode(baselineData.map(h => h.exertionLevel)),
            dataPoints: baselineData.length,
            createdAt: new Date(baselineData[0].date).getTime(),
            fatigueVariance: this._variance(baselineData.map(h => h.fatigueLevel)),
            sleepVariance: this._variance(baselineData.map(h => h.sleepDuration)),
        };
    }

    /**
     * Analyze recent trends (last 7 days)
     * Returns trend direction and strength for each metric
     */
    analyzeTrends(healthChecks) {
        if (healthChecks.length < 3) {
            return {
                fatigueTrend: 'stable',
                sleepTrend: 'stable',
                stressTrend: 'stable',
                exertionTrend: 'stable',
                confidence: 0,
            };
        }

        // Use last 7 days for trend analysis
        const recentChecks = healthChecks.slice(-this.TREND_WINDOW);

        return {
            fatigueTrend: this._calculateTrend(recentChecks.map(h => h.fatigueLevel)),
            sleepTrend: this._calculateTrend(recentChecks.map(h => h.sleepDuration)),
            stressTrend: this._calculateTrend(recentChecks.map(h => h.stressLevel)),
            exertionTrend: this._calculateTrend(recentChecks.map(h => this._exertionToNumber(h.exertionLevel))),
            confidence: Math.min(recentChecks.length / 7, 1), // Confidence increases with more data
            dataPoints: recentChecks.length,
        };
    }

    /**
     * Calculate deviation score from personal baseline
     * Score represents how much current state deviates from personal norm
     * Range: -1 to 1 (where 0 = perfect baseline match)
     */
    calculateDeviationScore(profile, baseline, healthChecks) {
        if (healthChecks.length === 0) {
            return { score: 0, components: {}, trends: this.analyzeTrends([]) };
        }

        // Get trends even if baseline isn't established yet
        const trends = this.analyzeTrends(healthChecks);

        // If no baseline yet, still return trends for guidance
        if (!baseline) {
            return {
                score: 0,
                components: {},
                trends,
                baselineMatch: 0
            };
        }

        const latest = healthChecks[healthChecks.length - 1];

        const components = {};
        let weightedScore = 0;

        // 1. FATIGUE DEVIATION (weight: 0.3)
        // Accounts for both absolute level and trend direction
        const fatigueDeviation = (latest.fatigueLevel - baseline.avgFatigue) / 5;
        const fatigueTrendWeight = this._trendToWeight(trends.fatigueTrend);
        components.fatigue = fatigueDeviation * 0.7 + fatigueTrendWeight * 0.3;
        weightedScore += components.fatigue * 0.3;

        // 2. SLEEP DEVIATION (weight: 0.25)
        // Measure of sleep consistency and adequacy
        // Adults typically need 7-9 hours; youth/elderly may differ
        const sleepDeviation = this._calculateSleepDeviation(latest.sleepDuration, profile.age);
        const sleepTrendWeight = this._trendToWeight(trends.sleepTrend) * -1; // Negative because more sleep is good
        components.sleep = sleepDeviation * 0.65 + sleepTrendWeight * 0.35;
        weightedScore += components.sleep * 0.25;

        // 3. STRESS DEVIATION (weight: 0.2)
        // High stress compared to baseline is concerning
        const stressDeviation = (latest.stressLevel - baseline.avgStress) / 5;
        const stressTrendWeight = this._trendToWeight(trends.stressTrend);
        components.stress = stressDeviation * 0.65 + stressTrendWeight * 0.35;
        weightedScore += components.stress * 0.2;

        // 4. RECOVERY BALANCE (weight: 0.15)
        // Exertion vs Sleep + Rest recovery
        // If high exertion without adequate sleep/recovery, risk increases
        const exertionValue = this._exertionToNumber(latest.exertionLevel);
        const recoveryBalance = this._calculateRecoveryBalance(
            exertionValue,
            latest.sleepDuration,
            healthChecks
        );
        components.recovery = recoveryBalance;
        weightedScore += components.recovery * 0.15;

        // 5. CONTEXT-SPECIFIC FACTORS (weight: 0.1)
        const contextScore = this._calculateContextScore(profile, latest, baseline);
        components.context = contextScore;
        weightedScore += components.context * 0.1;

        // Normalize score to -1 to 1 range
        const finalScore = Math.max(-1, Math.min(1, weightedScore));

        return {
            score: finalScore,
            components,
            trends,
            baselineMatch: this._calculateBaselineMatch(latest, baseline),
        };
    }

    /**
     * Classify risk level based on deviation score and contextual factors
     * Returns: { level, confidence, explanation }
     */
    classifyRisk(profile, baseline, healthChecks, deviationData) {
        const score = deviationData.score;
        const trends = deviationData.trends;
        const baselineMatch = deviationData.baselineMatch;

        let level = 'low';
        let confidence = 0.5;
        let riskFactors = [];
        let protectiveFactors = [];

        let numericLevel = 1;
        // Decision logic based on deviation score and trends
        if (score < -0.2) {
            level = 'low';
            numericLevel = 1;
            confidence = 0.8;
            protectiveFactors.push('Your metrics are better than your personal baseline');
        } else if (score < 0.2) {
            level = 'low';
            numericLevel = 2;
            confidence = 0.75;
            protectiveFactors.push('Your metrics are within your normal range');
        } else if (score < 0.4) {
            level = 'moderate';
            numericLevel = 3;
            confidence = 0.7;
            riskFactors.push('Some metrics are elevated compared to your baseline');
        } else if (score < 0.65) {
            level = 'moderate';
            numericLevel = 3;
            confidence = 0.75;
            riskFactors.push('Multiple metrics show sustained elevation');
        } else {
            level = 'elevated';
            numericLevel = 4;
            confidence = 0.8;
            riskFactors.push('Significant deviation from your personal baseline detected');
        }

        // Additional risk factor analysis
        if (trends.fatigueTrend === 'increasing' && score > 0.2) {
            riskFactors.push('Fatigue is increasing over the past week');
            if (numericLevel < 3) numericLevel = 3; // Boost level if trend is bad
        }
        if (trends.sleepTrend === 'decreasing' && score > 0.1) {
            riskFactors.push('Sleep duration is decreasing');
            if (numericLevel < 3) numericLevel = 3;
        }
        if (trends.stressTrend === 'increasing') {
            riskFactors.push('Stress levels are rising');
        }

        // Age-specific risk modulation
        if (profile.age >= 65) {
            // Elderly users: emphasize trend stability more than absolute values
            if (trends.fatigueTrend === 'stable' && trends.sleepTrend === 'stable') {
                protectiveFactors.push('Your patterns remain stable (important for your age group)');
            }
        }

        // Context-specific considerations
        if (profile.locationType === 'rural' || profile.occupation === 'farmer') {
            // Rural/farmers: seasonal exertion is expected
            if (trends.exertionTrend === 'increasing' && score > 0.5) {
                riskFactors.push('Sustained high exertion detected');
            }
        }

        return {
            level,
            numericLevel,
            score: Math.round(deviationData.score * 100) / 100,
            confidence: Math.round(confidence * 100),
            riskFactors,
            protectiveFactors,
            dataPointsUsed: healthChecks.length,
            baselineEstablished: baseline !== null && baseline.dataPoints >= this.MIN_BASELINE_DAYS,
        };
    }

    /**
     * Generate personalized guidance based on risk assessment
     * Focus on prevention, not diagnosis
     */
    generateGuidance(profile, riskData, healthChecks, deviationData) {
        const latest = healthChecks[healthChecks.length - 1];
        const guidance = [];

        // Safeguard: ensure deviationData has trends
        if (!deviationData || !deviationData.trends) {
            return guidance;
        }

        const trends = deviationData.trends;

        // 1. FATIGUE-BASED GUIDANCE
        if (latest.fatigueLevel >= 8) {
            guidance.push({
                category: 'Rest & Recovery',
                priority: 'high',
                suggestions: [
                    'Your fatigue level is quite high - prioritize rest today',
                    'Consider reducing planned activities if possible',
                    'Aim for 7-9 hours of sleep tonight',
                    'Light relaxation activities (walking, stretching) may help recovery',
                ],
            });
        } else if (latest.fatigueLevel >= 6 && trends.fatigueTrend === 'increasing') {
            guidance.push({
                category: 'Fatigue Management',
                priority: 'medium',
                suggestions: [
                    'Your fatigue has been increasing - monitor your workload',
                    'Build in 2-3 complete rest days this week',
                    'Stay hydrated throughout the day',
                    'Short breaks during work improve energy levels',
                ],
            });
        }

        // 2. SLEEP-BASED GUIDANCE
        if (latest.sleepDuration < 6 && profile.age < 65) {
            guidance.push({
                category: 'Sleep Hygiene',
                priority: 'high',
                suggestions: [
                    'Your sleep is below optimal for your age',
                    'Aim for 7-9 hours per night',
                    'Maintain consistent sleep/wake times',
                    'Reduce screen time 1 hour before bed',
                ],
            });
        } else if (trends.sleepTrend === 'decreasing') {
            guidance.push({
                category: 'Sleep Pattern',
                priority: 'medium',
                suggestions: [
                    'Your sleep duration has been decreasing',
                    'Check for stress or lifestyle changes affecting sleep',
                    'Create a relaxing bedtime routine',
                ],
            });
        }

        // 3. STRESS-BASED GUIDANCE
        if (latest.stressLevel >= 8) {
            guidance.push({
                category: 'Stress Management',
                priority: 'high',
                suggestions: [
                    'Stress levels are very high - take structured breaks',
                    'Practice deep breathing: 5 slow breaths, hold 4 seconds each',
                    'Identify stressors you can reduce or postpone',
                    'Physical activity (even 15-20 min) reduces stress hormones',
                ],
            });
        } else if (latest.stressLevel >= 6) {
            guidance.push({
                category: 'Stress Reduction',
                priority: 'medium',
                suggestions: [
                    'Moderate stress detected - build in relaxation time',
                    'Meditation or mindfulness for 10 minutes daily',
                    'Connect with support networks (friends, family, community)',
                    'Outdoor time can significantly reduce stress',
                ],
            });
        }

        // 4. EXERTION-RECOVERY BALANCE
        if (latest.exertionLevel === 'high' && latest.sleepDuration < 7) {
            guidance.push({
                category: 'Recovery Balance',
                priority: 'high',
                suggestions: [
                    'You have high physical exertion with insufficient sleep',
                    'Increase sleep to at least 7-8 hours for recovery',
                    'Add rest days between high exertion days',
                    'Light stretching helps muscle recovery',
                ],
            });
        } else if (latest.exertionLevel === 'high') {
            guidance.push({
                category: 'Exertion Management',
                priority: 'medium',
                suggestions: [
                    'High physical exertion detected',
                    'Ensure adequate protein intake for muscle recovery',
                    'Hydration: drink water regularly throughout activity',
                    'Warm-up before exertion, cool-down after',
                ],
            });
        }

        // 5. CONTEXT-SPECIFIC GUIDANCE
        if (profile.locationType === 'urban') {
            if (latest.stressLevel >= 6 || latest.fatigueLevel >= 7) {
                guidance.push({
                    category: 'Urban Lifestyle',
                    priority: 'medium',
                    suggestions: [
                        'Urban environments often increase stress levels',
                        'Find quiet spaces for breaks and recovery',
                        'Green spaces and parks reduce mental fatigue',
                        'Limit screen time during commutes/breaks',
                    ],
                });
            }
        }

        if (profile.locationType === 'rural' && profile.occupation === 'farmer') {
            if (latest.exertionLevel === 'high') {
                guidance.push({
                    category: 'Agricultural Work',
                    priority: 'medium',
                    suggestions: [
                        'Seasonal exertion is common - monitor cumulative fatigue',
                        'Increase hydration during outdoor work',
                        'Take breaks in shade during peak heat hours',
                        'Wear appropriate protective gear',
                    ],
                });
            }
        }

        if (profile.age >= 65) {
            guidance.push({
                category: 'Age-Specific Care',
                priority: 'medium',
                suggestions: [
                    'Maintain consistent daily routine for stability',
                    'Regular light activity improves overall health',
                    'Hydrate even if you dont feel thirsty',
                ],
            });
        }

        // 4. GENERAL WELLNESS (Fallback if no critical issues)
        if (guidance.length === 0) {
            guidance.push({
                category: 'General Wellness',
                priority: 'low',
                suggestions: [
                    'You are doing great! Keep maintaining your current routine.',
                    'Stay hydrated (8 glasses/day) to keep energy levels stable.',
                    'Consistency is key - try to go to bed at the same time.',
                    'A 10-minute walk today will boost your mood further.',
                ],
            });
        }

        return guidance;
    }

    // --- UTILITY METHODS ---

    _average(arr) {
        if (!arr || arr.length === 0) return 0;
        return arr.reduce((a, b) => a + b, 0) / arr.length;
    }

    _variance(arr) {
        if (!arr || arr.length === 0) return 0;
        const avg = this._average(arr);
        return arr.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / arr.length;
    }

    _mode(arr) {
        if (!arr || arr.length === 0) return null;
        const counts = {};
        let maxCount = 0;
        let mode = arr[0];
        arr.forEach(val => {
            counts[val] = (counts[val] || 0) + 1;
            if (counts[val] > maxCount) {
                maxCount = counts[val];
                mode = val;
            }
        });
        return mode;
    }

    /**
     * Calculate trend direction based on linear regression
     * Returns: 'increasing', 'decreasing', or 'stable'
     */
    _calculateTrend(values) {
        if (values.length < 2) return 'stable';

        // Simple linear regression to find trend
        const n = values.length;
        const xValues = Array.from({ length: n }, (_, i) => i);
        const sumX = xValues.reduce((a, b) => a + b, 0);
        const sumY = values.reduce((a, b) => a + b, 0);
        const sumXY = xValues.reduce((sum, x, i) => sum + x * values[i], 0);
        const sumX2 = xValues.reduce((sum, x) => sum + x * x, 0);

        const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);

        // Threshold for considering change significant
        const threshold = 0.1;

        if (slope > threshold) return 'increasing';
        if (slope < -threshold) return 'decreasing';
        return 'stable';
    }

    _trendToWeight(trend) {
        if (trend === 'increasing') return 0.5;
        if (trend === 'decreasing') return -0.5;
        return 0;
    }

    _exertionToNumber(exertion) {
        const map = { low: 1, medium: 2, high: 3 };
        return map[exertion] || 2;
    }

    _numberToExertion(num) {
        if (num <= 1.5) return 'low';
        if (num <= 2.5) return 'medium';
        return 'high';
    }

    /**
     * Sleep deviation considers age-appropriate sleep needs
     * Infants/young children: 9-14h
     * Teens: 8-10h
     * Adults: 7-9h
     * Elderly (65+): 7-8h
     */
    _calculateSleepDeviation(sleepDuration, age) {
        let optimalSleep = 7.5;

        if (age < 18) {
            optimalSleep = 9;
        } else if (age >= 65) {
            optimalSleep = 7.5;
        }

        // Deviation from optimal sleep
        const deviation = sleepDuration - optimalSleep;

        // Normalize: ±2 hours = max deviation
        return Math.max(-1, Math.min(1, deviation / 3));
    }

    /**
     * Recovery balance = ratio of exertion to recovery capability
     * High exertion + low sleep = poor recovery balance
     */
    _calculateRecoveryBalance(exertion, sleepDuration, healthChecks) {
        // Base recovery score from sleep
        const sleepScore = Math.min(sleepDuration / 8, 1); // Max at 8 hours

        // Exertion demand
        const exertionDemand = exertion / 3; // Normalize to 0-1

        // Count rest days (exertion = 'low') in last 7 days
        const restDays = healthChecks.slice(-7)
            .filter(h => h.exertionLevel === 'low').length;
        const restScore = restDays / 7; // Ideal: 2-3 rest days per week

        // Balance: if exertion > recovery capacity, score is positive (bad)
        const balance = exertionDemand - (sleepScore * 0.6 + restScore * 0.4);

        return Math.max(-1, Math.min(1, balance));
    }

    /**
     * Context-specific scoring based on profile and situation
     */
    _calculateContextScore(profile, latest, baseline) {
        let score = 0;

        // Occupation-specific factors
        if (profile.occupation === 'farmer' || profile.occupation === 'laborer') {
            // Physical workers typically have higher exertion tolerance
            if (latest.exertionLevel === 'high' && latest.sleepDuration >= 7) {
                score -= 0.2; // Slightly better tolerance for expected exertion
            }
        }

        // Location-specific factors
        if (profile.locationType === 'rural') {
            // Rural areas may have environmental stressors (pollution, heat)
            if (latest.symptoms && latest.symptoms.toLowerCase().includes('heat')) {
                score += 0.2;
            }
        }

        if (profile.locationType === 'urban') {
            // Urban areas: stress, pollution, sedentary work
            if (latest.stressLevel > baseline.avgStress + 2) {
                score += 0.15;
            }
        }

        // Age-specific factors
        if (profile.age >= 65) {
            // Elderly: less physiological reserve, slower recovery
            if (latest.exertionLevel === 'high') {
                score += 0.15; // Higher risk for same exertion
            }
        }

        return Math.max(-0.5, Math.min(0.5, score));
    }

    /**
     * Calculate how well current metrics match baseline
     */
    _calculateBaselineMatch(latest, baseline) {
        if (!baseline) return 0;

        const fatigueMatch = 1 - Math.abs(latest.fatigueLevel - baseline.avgFatigue) / 10;
        const sleepMatch = 1 - Math.abs(latest.sleepDuration - baseline.avgSleep) / 12;
        const stressMatch = 1 - Math.abs(latest.stressLevel - baseline.avgStress) / 10;

        return (fatigueMatch + sleepMatch + stressMatch) / 3;
    }

    /**
     * Generate General Wellness Advice based on Weather (Real-Time)
     */
    getSeasonalAdvice(temperature, weatherCode) {
        let advice = {
            diet: [],
            lifestyle: []
        };

        // Temperature based
        if (temperature >= 35) {
            advice.diet = ['Drink Buttermilk (Chaas)', 'Eat Watermelon & Cucumber', 'Avoid spicy curries', 'Raw Mango Panna'];
            advice.lifestyle = ['Stay indoors during afternoon', 'Wear cotton clothes', 'Watch for Heat Stroke symptoms'];
        } else if (temperature >= 25 && temperature < 35) {
            advice.diet = ['Stay hydrated', 'Seasonal fruits', 'Light home-cooked meals'];
            advice.lifestyle = ['Regular activity is good'];
        } else if (temperature < 15) {
            advice.diet = ['Ginger Tea', 'Turmeric Milk', 'Dates & Nuts', 'Warm soups'];
            advice.lifestyle = ['Keep extremities warm', 'Moisturize skin'];
        } else {
            advice.diet = ['Balanced diet', 'Green leafy vegetables'];
            advice.lifestyle = ['Ideal weather for exercise'];
        }

        // Specific Weather Codes (simplified OpenMeteo codes)
        // 51-67: Rain vs 0-3: Clear
        if (weatherCode >= 51 && weatherCode <= 67) { // Rain
            advice.diet.push('Avoid street food (infection risk)');
            advice.diet.push('Bitter foods (Neem/Karela) for immunity');
            advice.lifestyle.push('Watch out for stagnant water (Dengue risk)');
        }

        return advice;
    }

    /**
     * Advanced Environmental Risk Analysis (National Award Feature)
     * Combines: Profile (Asthma) + Weather (Hum/Temp) + AQI
     */
    analyzeEnvironmentalRisk(profile, weatherData) {
        let alerts = [];

        // AQI Risk Logic
        if (weatherData.aqi !== '--') {
            const aqi = parseInt(weatherData.aqi);
            const hasRespiratoryIssue = profile.medicalConditions &&
                (profile.medicalConditions.toLowerCase().includes('asthma') ||
                    profile.medicalConditions.toLowerCase().includes('lung') ||
                    profile.medicalConditions.toLowerCase().includes('breathing'));

            if (aqi > 150) {
                alerts.push({
                    level: 'high',
                    message: `⚠️ Air Quality is Poor (${aqi}). ${hasRespiratoryIssue ? 'Since you have breathing issues, stay indoors!' : 'Wear a mask outside.'}`
                });
            } else if (aqi > 100 && hasRespiratoryIssue) {
                alerts.push({
                    level: 'medium',
                    message: `⚠️ Air Quality is Moderate (${aqi}), but risky for your condition. Limit outdoor exercise.`
                });
            }
        }

        // Heat Risk Logic (Heatwave)
        if (weatherData.temp > 40) {
            alerts.push({
                level: 'high',
                message: `🔥 EXTREME HEATWAVE! Temperature is ${weatherData.temp}°C. Avoid all outdoor activity. Drink 4-5 liters of water.`
            });
        } else if (weatherData.temp > 35) {
            const isElderly = profile.age > 60;
            alerts.push({
                level: 'medium',
                message: `🔥 High Heat Alert (${weatherData.temp}°C). ${isElderly ? 'Elderly should stay in the shade and drink buttermilk.' : 'Stay hydrated and avoid direct sun.'}`
            });
        }

        // Cold Risk Logic (Coldwave)
        if (weatherData.temp < 10) {
            alerts.push({
                level: 'high',
                message: `❄️ COLDWAVE ALERT! Temperature is ${weatherData.temp}°C. Keep yourself warm. Cover chest and ears to prevent pneumonia.`
            });
        } else if (weatherData.temp < 15) {
            alerts.push({
                level: 'medium',
                message: `❄️ It is quite cold (${weatherData.temp}°C). Wear layers and drink warm liquids like turmeric milk.`
            });
        }

        // Humidity + Heat (Sultry)
        if (weatherData.temp > 30 && weatherData.humidity > 70) {
            alerts.push({
                level: 'medium',
                message: `💦 High Humidity & Heat. You will sweat a lot. Increase salt intake slightly to avoid cramps.`
            });
        }

        return alerts;
    }
}

// Create singleton instance
const aiEngine = new AIEngine();
