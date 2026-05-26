export const geoTopic = {
  id: "geo",
  title: "Geothermal Energy",
  shortTitle: "Geothermal",
  emoji: "🌋",
  mascot: "🦊",
  accent: "rose",
  lessonColor: "bg-rose-500",
  gradient: "from-rose-100 via-red-50 to-orange-100",
  border: "border-rose-300",
  prompt: "Geothermal systems use Earth’s internal heat for power and heating",
  intro: "Geothermal energy uses heat from inside Earth for electricity generation and direct heating. This module focuses on reservoirs steam turbines heat pumps baseload power drilling limits and location dependence.",
  badge: "Geothermal Systems Thinker",
  guidedHint: "Start with heat below Earth’s surface. Then ask how that heat can move a turbine or heat a building.",
  conceptCheck: "Why is geothermal power more location dependent than solar power",
  recap: [
    "Geothermal energy comes from heat below Earth’s surface",
    "Steam or hot fluid can drive turbines",
    "Geothermal can provide steady baseload electricity in suitable places",
    "Ground source heat pumps can heat and cool buildings",
    "Limits include drilling cost location dependence mineral scaling and possible seismic risk"
  ],
  example: "In geothermal power plants hot underground fluid can create steam or transfer heat to another fluid which then spins a turbine connected to a generator.",
  hardQuestion: "Why is geothermal energy more common in volcanic or tectonically active regions",
  questions: [
    {
      type: "Energy source",
      question: "Geothermal energy mainly comes from",
      choices: ["Heat inside Earth", "Moonlight", "Ocean tides only", "Burning coal underground"],
      answer: "Heat inside Earth",
      hint: "Geo means Earth and thermal means heat.",
      scaffold: "Break down the word geothermal. What do the two parts mean",
      explanation: "Geothermal energy uses heat stored below Earth’s surface from natural radioactive decay and leftover planetary heat."
    },
    {
      type: "Reliability",
      question: "Geothermal power can provide more steady output than solar or wind in suitable locations",
      choices: ["True", "False"],
      answer: "True",
      hint: "Underground heat does not disappear at night.",
      scaffold: "Compare sunlight wind and underground heat. Which is least affected by daily weather",
      explanation: "Geothermal heat is available day and night so geothermal plants can often provide steady baseload power."
    },
    {
      type: "System component",
      question: "In many geothermal power plants hot fluid produces ______ that drives a turbine",
      choices: ["Steam", "Ice", "Petrol", "Plastic"],
      answer: "Steam",
      hint: "Hot water under pressure can become this gas like form.",
      scaffold: "What can hot fluid produce that pushes turbine blades",
      explanation: "Steam or vapor produced from geothermal heat can spin a turbine connected to a generator."
    },
    {
      type: "Application",
      question: "Which technology can use moderate ground temperature to heat and cool buildings",
      choices: ["Geothermal heat pump", "Coal boiler", "Diesel engine", "Open fire"],
      answer: "Geothermal heat pump",
      hint: "It transfers heat with the ground instead of burning fuel directly.",
      scaffold: "Think about a system that moves heat between a building and the ground.",
      explanation: "Geothermal heat pumps exchange heat with the ground to provide efficient heating and cooling."
    },
    {
      type: "Project limitation",
      question: "Which challenge can limit geothermal projects",
      choices: ["High drilling cost", "No need for location study", "Zero underground risk", "Only works with sunlight"],
      answer: "High drilling cost",
      hint: "Accessing underground heat can require deep wells.",
      scaffold: "What expensive engineering step is needed before using deep geothermal heat",
      explanation: "Geothermal projects may need deep drilling and careful resource studies which can make early project costs high."
    }
  ]
};
