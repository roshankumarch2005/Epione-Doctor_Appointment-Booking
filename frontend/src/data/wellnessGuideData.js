export const DAILY_HABITS = [
  {
    id: 'hydrate',
    timeWindow: 'Morning & All Day',
    title: 'Structured Hydration (2.5–3 L)',
    category: 'Hydration',
    summary:
      'Start with 300–400 ml of plain water within 15 minutes of waking and sip evenly rather than chugging late at night.',
    actionSteps: [
      'Drink 1 glass before morning tea or coffee to restore overnight fluid loss.',
      'Keep a measured bottle at your desk; target pale-straw urine color.',
      'Taper heavy water intake 90 minutes before bed to protect deep sleep.',
    ],
  },
  {
    id: 'yoga',
    timeWindow: '6:30 AM – 8:00 AM',
    title: 'Yoga, Mobility & Pranayama (20 min)',
    category: 'Movement & Breath',
    summary:
      'Pair gentle spine articulation with slow nasal breathing to lower resting heart rate, stiffness, and cortisol.',
    actionSteps: [
      '3–5 slow rounds of Surya Namaskar or Cat-Cow + Child’s Pose.',
      '5 minutes of Anulom Vilom (alternate nostril breathing) or 4-4-6 Box Breathing.',
      'Gentle Bhujangasana (Cobra) and thoracic twists for desk-posture recovery.',
    ],
  },
  {
    id: 'postmeal-walk',
    timeWindow: 'After Lunch & Dinner',
    title: '10-Minute Post-Meal Walk Rule',
    category: 'Metabolic',
    summary:
      'Walking gently for 10–15 minutes right after eating lets leg muscles absorb blood glucose without sharp insulin surges.',
    actionSteps: [
      'Stand up within 15 minutes of finishing lunch and dinner.',
      'Walk at a conversational pace indoors or outdoors — no intense sprinting needed.',
      'Helps both blood sugar stability and acidity/bloating reduction.',
    ],
  },
  {
    id: 'plate-balance',
    timeWindow: 'Every Main Meal',
    title: 'Clinical 50-25-25 Plate Sequence',
    category: 'Nutrition',
    summary:
      'Eat fiber-rich vegetables first, protein second, and starches last to flatten post-meal energy crashes.',
    actionSteps: [
      '50% non-starchy vegetables or fresh salad for fiber & micronutrients.',
      '25% protein (dal, paneer, eggs, fish, tofu, sprouts, or lean poultry).',
      '25% complex carbohydrates (millets, brown/hand-pounded rice, whole roti).',
    ],
  },
  {
    id: 'sunlight',
    timeWindow: 'Within 1 Hr of Waking',
    title: '15 Minutes Morning Sunlight',
    category: 'Circadian',
    summary:
      'Natural outdoor morning light calibrates melatonin timing for night sleep and supports natural Vitamin D synthesis.',
    actionSteps: [
      'Step onto a balcony or outdoors without sunglasses for 10–15 minutes.',
      'Skip sunglasses briefly (without staring at the sun) for circadian alertness.',
    ],
  },
  {
    id: 'posture-eyes',
    timeWindow: 'Every 45 Minutes',
    title: 'Desk Reset & 20-20-20 Eye Rule',
    category: 'Ergonomics',
    summary:
      'Protect cervical spine alignment, wrist tendons, and tear-film stability during long study or coding blocks.',
    actionSteps: [
      'Every 20 minutes, look 20 feet away for 20 seconds to relax ciliary eye muscles.',
      'Every 45 minutes, stand up for 2 minutes of shoulder rolls and calf raises.',
    ],
  },
  {
    id: 'stress-hygiene',
    timeWindow: 'Evening Wind-Down',
    title: 'Nervous System Downshift',
    category: 'Mental Health',
    summary:
      'Chronic sympathetic activation elevates blood pressure, gastric acid, and skin flare-ups.',
    actionSteps: [
      'Take 6 slow physiological sighs (two nasal inhales, long slow exhale) after work.',
      'Avoid doom-scrolling news or stressful arguments right before dinner.',
    ],
  },
  {
    id: 'sleep-window',
    timeWindow: '10:30 PM – 6:30 AM',
    title: 'Consistent 7–8 Hour Sleep Window',
    category: 'Recovery',
    summary:
      'Regular wake time matters even more than bedtime for insulin sensitivity, memory consolidation, and immune repair.',
    actionSteps: [
      'Finish your last meal 2.5–3 hours before lying down.',
      'Keep room cool, dark, and dim screens 45 minutes before sleeping.',
    ],
  },
]

export const CONDITION_GUIDES = [
  {
    id: 'diabetes',
    name: 'Diabetes / Blood Sugar Care',
    tag: 'METABOLIC',
    speciality: 'General physician',
    overview:
      'Focuses on blunting post-meal glucose spikes, preserving muscle insulin sensitivity, and preventing microvascular fatigue.',
    dailySchedule: [
      'Morning: Hydrate before tea/coffee; eat protein + soaked nuts rather than sugary biscuits.',
      'Pre-Meal Habit: Start lunch and dinner with a bowl of fiber salad before rice or rotis.',
      'Post-Meal (Critical): Walk lightly for 10–15 minutes after every major meal.',
      'Night: Inspect feet for cuts/dryness and keep an unwavering sleep schedule (poor sleep raises fasting sugar).',
    ],
    eatMore: [
      'Whole moong, chana, paneer, eggs, leafy greens, okra, fenugreek (methi) seeds, berries/guava',
    ],
    limitItems: [
      'Liquid calories (fruit juices, sodas), refined maida snacks, white-flour desserts on an empty stomach',
    ],
    yogaAndActivity:
      '150 min/week brisk walking + 2 days resistance exercises; Yoga: Mandukasana, Ardha Matsyendrasana, Vajrasana after meals.',
    redFlags:
      'Shakiness/cold sweats (low sugar <70 mg/dL), blurred vision, non-healing foot sores, or persistent excessive thirst.',
  },
  {
    id: 'hypertension',
    name: 'High Blood Pressure (BP)',
    tag: 'CARDIOVASCULAR',
    speciality: 'General physician',
    overview:
      'Reduces arterial vessel wall strain through sodium-potassium balance, calm breathwork, and steady aerobic movement.',
    dailySchedule: [
      'Morning Check: Measure BP at the same time before caffeine — sit quietly 5 mins, feet flat, arm supported at heart height.',
      'Daytime Meals: Follow DASH ratios; flavor food with lemon, herbs, and spices instead of extra table salt.',
      'Afternoon Reset: 10 minutes of slow 6-breaths-per-minute Pranayama reduces systolic spikes.',
      'Medication Rule: Never skip BP tablets just because readings look normal; control comes from consistency.',
    ],
    eatMore: [
      'Potassium-rich banana, coconut water (unless kidney-restricted), spinach, oats, beetroot, flaxseeds, garlic',
    ],
    limitItems: [
      'Pickles, papads, packaged chips, instant soups, processed sauces, excess sodium (>1 tsp salt/day total)',
    ],
    yogaAndActivity:
      'Steady Zone-2 walking/cycling 30–40 min daily; avoid heavy breath-holding Valsalva straining; Yoga: Shavasana, Anulom Vilom, Bhramari.',
    redFlags:
      'BP >= 180/120 mmHg, crushing chest tightness, sudden severe headache, numbness, or shortness of breath — seek urgent care.',
  },
  {
    id: 'heart-cholesterol',
    name: 'Heart Health & Cholesterol',
    tag: 'LIPIDS',
    speciality: 'General physician',
    overview:
      'Targets LDL reduction, triglyceride control, and vascular elasticity via soluble fiber and daily movement.',
    dailySchedule: [
      'Morning: 30 minutes brisk morning walk or cycling at a pace where you can talk comfortably.',
      'Meals: Include 1 serving of soluble fiber daily (oats, apples, chia, legumes) to bind dietary cholesterol.',
      'Afternoon: Swap deep-fried snacks for roasted chana, walnuts, or unsalted almonds.',
      'Night: Keep dinner light; avoid sleeping immediately after heavy ghee/butter meals.',
    ],
    eatMore: [
      'Steel-cut oats, walnuts, fatty fish/flaxseed (Omega-3), olive/mustard oil in moderation, colorful vegetables',
    ],
    limitItems: [
      'Reheated frying oils, bakery trans-fats, vanaspati, processed meats, excess refined sugar (raises triglycerides)',
    ],
    yogaAndActivity:
      'Daily 7,000–9,000 steps + Tadasana, gentle Surya Namaskar, Bhujangasana, stress-lowering meditation.',
    redFlags:
      'Chest pressure radiating to jaw/left arm, unusual breathlessness walking uphill, dizziness or palpitations.',
  },
  {
    id: 'acidity-gut',
    name: 'Acidity, Reflux & Gut Care',
    tag: 'DIGESTIVE',
    speciality: 'Gastroenterologist',
    overview:
      'Prevents lower-esophageal valve irritation and supports gut microbiome rhythm with meal spacing and upright posture.',
    dailySchedule: [
      'Morning: Avoid strong black coffee or spicy food first thing on an empty stomach.',
      'Meals: Eat smaller, calm meals at fixed hours; chew food thoroughly rather than rushing.',
      'Post-Meal: Stay upright for at least 30–45 min after eating; wait 2.5–3 hours before bedtime.',
      'Sleep Posture: Sleep slightly elevated or on your left side if nocturnal heartburn occurs.',
    ],
    eatMore: [
      'Buttermilk (chaas), curd, steamed vegetables, bananas, soaked fennel (saunf), ginger infusion, oats',
    ],
    limitItems: [
      'Midnight spicy meals, carbonated sodas, deep-fried foods, excess chili/mint, heavy caffeine on empty stomach',
    ],
    yogaAndActivity:
      'Vajrasana for 5–10 minutes post meals, Pawanmuktasana, calm morning walks; avoid upside-down inversions right after eating.',
    redFlags:
      'Difficulty swallowing, black/tarry stools, persistent vomiting, unintended weight loss, or pain waking you at night.',
  },
  {
    id: 'migraine-nerve',
    name: 'Migraine & Nerve Wellness',
    tag: 'NEUROLOGY',
    speciality: 'Neurologist',
    overview:
      'Stabilizes sensory threshold triggers — irregular sleep, skipped meals, glare, and dehydration — before pain cascades.',
    dailySchedule: [
      'Morning: Wake up within the same 30-minute window daily (even weekends) to prevent weekend migraines.',
      'Daytime: Never skip meals or water; keep hydration electrolytes handy in hot weather.',
      'Screens: Use anti-glare warm lighting and follow the 20-20-20 visual break rule.',
      'Trigger Log: Note food, sleep, or screen patterns in Epione Consult Chat whenever an attack occurs.',
    ],
    eatMore: [
      'Magnesium-rich pumpkin seeds, spinach, almonds, hydrating fruits, omega-3 fats, ginger tea',
    ],
    limitItems: [
      'Skipping meals, abrupt caffeine withdrawal or overuse (>2 cups), bright flickering screens in dark rooms',
    ],
    yogaAndActivity:
      'Neck/trapezius release stretches, Bhramari Pranayama (humming bee breath), gentle Nadi Shodhana; dark quiet room rest on aura onset.',
    redFlags:
      'Sudden "thunderclap" worst headache, fever + stiff neck, slurred speech, vision loss, or limb weakness.',
  },
  {
    id: 'pcos-hormonal',
    name: 'PCOS & Hormonal Balance',
    tag: 'ENDOCRINE / OBG',
    speciality: 'Gynecologist',
    overview:
      'Improves insulin signaling, ovulation regularity, and inflammation control through strength work and protein balance.',
    dailySchedule: [
      'Morning: Prioritize a protein-rich breakfast (20g+) instead of carb-only tea/toast.',
      'Training: Include 3 days/week of strength/resistance workouts — muscle acts as an insulin sponge.',
      'Daily: 8,000+ steady steps + 10 min post-meal walking.',
      'Sleep & Cycle Track: Track cycle dates consistently and protect 7.5+ hours of restorative sleep.',
    ],
    eatMore: [
      'Spearmint tea, flax/pumpkin seeds, high-fiber greens, sprouts, eggs/paneer/tofu, low-GI millets',
    ],
    limitItems: [
      'Sugary coffee beverages, ultra-processed snacks, late-night sweet cravings',
    ],
    yogaAndActivity:
      'Baddha Konasana (Butterfly), Supta Baddha Konasana, Malasana (Garland squat), Surya Namaskar + resistance training.',
    redFlags:
      'Missed periods >90 days, severe pelvic pain, heavy prolonged bleeding, or sudden rapid weight/hair changes.',
  },
  {
    id: 'skin-immunity',
    name: 'Skin Barrier, Hair & Allergies',
    tag: 'DERMATOLOGY',
    speciality: 'Dermatologist',
    overview:
      'Protects collagen, reduces inflammatory flare-ups, and preserves scalp/skin hydration without over-exfoliating.',
    dailySchedule: [
      'Morning: Gentle non-stripping cleanser, basic moisturizer, and broad-spectrum SPF 30+ sunscreen indoors/outdoors.',
      'Nutrition: Pair adequate daily protein & iron/zinc foods with hydration.',
      'Hygiene: Change pillowcases weekly; avoid hot scalding water showers that strip skin lipids.',
      'Night: Wash off sweat/pollution gently; apply plain barrier moisturizer before bed.',
    ],
    eatMore: [
      'Vitamin-C citrus/amla, carrots/pumpkin, walnuts, protein legumes/eggs, probiotic curd',
    ],
    limitItems: [
      'Harsh DIY lemon/baking-soda scrubs, picking acne lesions, excessive dairy-sugar spikes if acne-prone',
    ],
    yogaAndActivity:
      'Stress-lowering Pranayama (stress directly triggers eczema/hair shedding), regular sweat-inducing cardio followed by a quick cleanse.',
    redFlags:
      'Spreading painful rash with fever, blistering sores, sudden hives with lip/throat swelling, or changing dark moles.',
  },
]

export const AGE_PLAYBOOKS = [
  {
    id: 'kids',
    range: 'Ages 5 – 12',
    label: 'Growing Kids',
    focus: 'Bone Density, Vision Protection & Joyful Play',
    speciality: 'Pediatricians',
    habits: [
      'Active Play: At least 60 minutes daily of outdoor running, cycling, or sports — builds peak childhood bone mass.',
      'Screen Discipline: Keep recreational screens away during meals and 1 hour before bedtime; enforce outdoor light exposure for myopia prevention.',
      'Real Food Plate: Prioritize milk/curd, eggs/dal, fruits, and nuts over packaged chips or sweetened juices.',
      'Hygiene & Vaccines: Handwashing before meals, brushing twice daily, and staying on schedule with pediatric boosters.',
    ],
    sleepTarget: '9 – 11 hours / night',
    screeningTip: 'Annual vision & dental screening + growth-chart height/weight tracking.',
  },
  {
    id: 'teens',
    range: 'Ages 13 – 24',
    label: 'Teens & Young Adults',
    focus: 'Circadian Rhythm, Posture & Early Habit Foundation',
    speciality: 'General physician',
    habits: [
      'Fix Sleep Drift: Even with late study schedules, keep wake time stable within ~1 hour to protect mood and focus.',
      'Caffeine Cutoff: Avoid energy drinks or coffee after 3:00 PM so deep sleep cycles aren’t fragmented.',
      'Study Posture & Fitness: Build 3x/week bodyweight or gym strength + stretch neck/hamstrings daily.',
      'Stress & Skin: Use basic sunscreen + cleanser, and swap endless night scrolling for 5 minutes of slow breathing.',
    ],
    sleepTarget: '8 – 9 hours / night',
    screeningTip: 'Baseline hemoglobin/iron (especially young women), Vitamin D/B12 if fatigued.',
  },
  {
    id: 'adults',
    range: 'Ages 25 – 44',
    label: 'Working Adults',
    focus: 'Countering Desk Sedentariness & Metabolic Prevention',
    speciality: 'General physician',
    habits: [
      'Break Up Sitting: 2 minutes of movement every 45 minutes beats sitting 10 hours even if you hit the gym once.',
      'Weekly Target: Combine 150 min moderate cardio (or 8,000+ steps/day) + 2 resistance sessions.',
      'Work Boundary: Hard stop on heavy meals and bright work screens late at night to control cortisol & weight.',
      'Stress Buffer: 15-minute yoga or evening walk offline to decompress after work.',
    ],
    sleepTarget: '7 – 8 hours / night',
    screeningTip: 'Annual baseline blood pressure, fasting glucose / HbA1c, lipid profile, liver/kidney & Vitamin D/B12.',
  },
  {
    id: 'midlife',
    range: 'Ages 45 – 59',
    label: 'Midlife & Prime Years',
    focus: 'Muscle Preservation, BP/Sugar Vigilance & Joint Care',
    speciality: 'General physician',
    habits: [
      'Strength Is Non-Negotiable: 2–3 strength sessions weekly counteract age-related muscle and bone loss.',
      '10-Min Post-Meal Walks: Crucial at this stage to keep fasting glucose and triglycerides flat.',
      'Consistent Home Monitoring: Log blood pressure and waist circumference monthly.',
      'Joint Warmup: 10 minutes of hip, shoulder, and knee mobility (Yoga/Tai-chi) before brisk exercise.',
    ],
    sleepTarget: '7 – 8 hours / night',
    screeningTip: 'Every 6–12 months: BP, HbA1c, Lipids, ECG / cardiac evaluation, eye pressure, plus age-appropriate cancer screenings.',
  },
  {
    id: 'seniors',
    range: 'Ages 60+',
    label: 'Older Adults & Seniors',
    focus: 'Balance, Fall Prevention, Protein & Hydration Cues',
    speciality: 'General physician',
    habits: [
      'Scheduled Hydration: Thirst signals weaken after 60 — drink small glasses on a clock schedule through the afternoon.',
      'Protein Per Meal: Include easy-to-digest protein (curd, dal, paneer, fish, eggs) at breakfast, lunch, and dinner to prevent frailty.',
      'Balance & Ankle Drills: Heel-to-toe walks and supported single-leg stands daily sharply lower fall risk.',
      'Morning Sunlight & Routine: Gentle morning mobility outdoors + well-lit walkways and organized pill boxes.',
    ],
    sleepTarget: '7 – 8 hours (short <25m nap)',
    screeningTip: 'Semi-annual physician medication review, BP/sugar check, bone density (DEXA), vision & hearing checks.',
  },
]

export const YOGA_BREATH_ROUTINES = [
  {
    name: 'Anulom Vilom (Alternate Nostril)',
    duration: '5 mins · Morning or Evening',
    benefit: 'Calms sympathetic nervous drive, lowers BP spikes, and sharpens mental focus.',
    howTo:
      'Sit tall. Inhale gently through left nostril (4s), close and exhale slowly through right nostril (6s), inhale right (4s), exhale left (6s).',
  },
  {
    name: 'Vajrasana (Thunderbolt Pose)',
    duration: '5–10 mins · Right After Meals',
    benefit: 'Enhances pelvic digestion flow, reduces post-meal acidity, bloating, and lethargy.',
    howTo:
      'Kneel comfortably with hips resting on heels (place a thin cushion under ankles if needed), spine upright, slow nasal breathing.',
  },
  {
    name: 'Marjaryasana–Bitilasana (Cat–Cow)',
    duration: '3 mins · Desk / Morning',
    benefit: 'Decompresses stiff lower back & neck muscles built up from long sitting.',
    howTo:
      'On hands and knees, inhale to gently arch spine lifting chest, exhale slowly to round upper back toward ceiling.',
  },
  {
    name: 'Box Breathing (4–4–4–4)',
    duration: '3 mins · Any Stress Spike',
    benefit: 'Rapidly steadies heart rate and anxiety before exams, meetings, or sleep.',
    howTo:
      'Inhale silently 4 seconds → hold gently 4 seconds → exhale smoothly 4 seconds → pause empty 4 seconds. Repeat 6 rounds.',
  },
]
