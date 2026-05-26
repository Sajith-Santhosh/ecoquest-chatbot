export const solarTopic = {
  id: "solar",
  title: "Solar Energy",
  shortTitle: "Solar",
  emoji: "☀️",
  mascot: "🌞",
  accent: "amber",
  lessonColor: "bg-amber-400",
  gradient: "from-amber-100 via-yellow-50 to-orange-100",
  border: "border-amber-300",
  prompt: "Photovoltaic systems convert sunlight into electricity",
  intro: "Solar energy uses photovoltaic cells to convert sunlight into electrical energy. In this module we look at energy conversion efficiency storage inverters grid connection and environmental impact.",
  badge: "Solar Systems Thinker",
  guidedHint: "Think about what solar panels receive from the Sun and what type of useful energy we want at the end.",
  conceptCheck: "Can you explain why solar panels need an inverter before most homes can use the electricity",
  recap: [
    "Photovoltaic cells convert sunlight into DC electricity",
    "Inverters convert DC electricity into AC electricity",
    "Solar output changes with weather time of day shading and panel angle",
    "Batteries help store extra energy for later use",
    "Solar power is clean during operation but still needs materials land and recycling planning"
  ],
  example: "A rooftop solar system usually has solar panels an inverter safety switches a meter and sometimes a battery. During the day it can power appliances and send extra electricity to the grid.",
  hardQuestion: "How do panel angle shading temperature and inverter losses affect total solar PV output",
  questions: [
    {
      type: "Concept check",
      question: "What type of electricity is produced directly by photovoltaic cells before it reaches an inverter",
      choices: ["Direct current", "Alternating current", "Static electricity", "Mechanical power"],
      answer: "Direct current",
      hint: "The current from a solar panel flows in one direction before conversion.",
      scaffold: "First identify what PV cells produce. Then think what device changes it for household use.",
      explanation: "Photovoltaic cells produce direct current. An inverter converts it into alternating current for homes and grid connection."
    },
    {
      type: "Misconception check",
      question: "Higher panel temperature always improves solar panel efficiency",
      choices: ["True", "False"],
      answer: "False",
      hint: "Sunlight helps solar panels but heat and sunlight are not the same thing.",
      scaffold: "Ask yourself whether electrical components usually perform better when they get very hot.",
      explanation: "Most silicon solar panels become slightly less efficient at higher temperatures even though they need sunlight to operate."
    },
    {
      type: "Key term",
      question: "Solar panels convert sunlight into electricity using ______ cells",
      choices: ["Photovoltaic", "Electrolytic", "Thermal", "Magnetic"],
      answer: "Photovoltaic",
      hint: "The word means converting light into voltage or electricity.",
      scaffold: "Break the word into photo meaning light and voltaic meaning electricity.",
      explanation: "Photovoltaic cells use semiconductor materials to convert light energy into electrical energy."
    },
    {
      type: "System thinking",
      question: "Which device converts DC electricity from solar panels into AC electricity for normal household use",
      choices: ["Inverter", "Transformer only", "Fuse", "Water turbine"],
      answer: "Inverter",
      hint: "This device changes the form of current not the energy source itself.",
      scaffold: "Look at the path solar panel to home appliance. What needs to change before the appliance uses it",
      explanation: "An inverter converts direct current from solar panels or batteries into alternating current used by most appliances."
    },
    {
      type: "Application",
      question: "Why are batteries important in many solar power systems",
      choices: ["They store extra energy", "They create sunlight", "They increase fossil fuel use", "They replace all wiring"],
      answer: "They store extra energy",
      hint: "Think about what happens at night or during cloudy hours.",
      scaffold: "Solar generation and electricity demand do not always happen at the same time. What solves that timing problem",
      explanation: "Batteries store extra solar electricity so it can be used at night during cloudy periods or when demand is higher."
    }
  ]
};
