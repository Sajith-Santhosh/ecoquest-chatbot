export const windTopic = {
  id: "wind",
  title: "Wind Energy",
  shortTitle: "Wind",
  emoji: "🌬️",
  mascot: "🦉",
  accent: "sky",
  lessonColor: "bg-sky-500",
  gradient: "from-sky-100 via-blue-50 to-cyan-100",
  border: "border-sky-300",
  prompt: "Wind turbines convert kinetic energy in moving air into electricity",
  intro: "Wind energy uses the kinetic energy of moving air. The module focuses on blades generators wind speed site selection intermittency grid balancing and environmental tradeoffs.",
  badge: "Wind Systems Thinker",
  guidedHint: "Start from moving air then follow the energy transfer into blade rotation and electricity.",
  conceptCheck: "Why does wind speed matter so much for turbine output",
  recap: [
    "Wind turbines capture kinetic energy from moving air",
    "Blades rotate a shaft connected to a generator",
    "Taller towers often reach stronger steadier winds",
    "Wind output is variable and needs grid balancing",
    "Wind power is low carbon but site choice matters for noise wildlife and maintenance"
  ],
  example: "Offshore wind farms are often productive because winds over the sea can be stronger and steadier with fewer obstacles than on land.",
  hardQuestion: "Why does a small increase in wind speed cause a much larger increase in turbine power output",
  questions: [
    {
      type: "Energy conversion",
      question: "What form of energy in moving air is captured by wind turbine blades",
      choices: ["Kinetic energy", "Chemical energy", "Nuclear energy", "Thermal radiation"],
      answer: "Kinetic energy",
      hint: "Moving objects or moving fluids have this type of energy.",
      scaffold: "Wind is air in motion. What energy is linked with motion",
      explanation: "Wind turbines capture kinetic energy from moving air and convert it into rotational motion."
    },
    {
      type: "Misconception check",
      question: "Wind power output is constant all day and night",
      choices: ["True", "False"],
      answer: "False",
      hint: "Think about weather changes and wind speed changes.",
      scaffold: "If wind speed changes over time what happens to electricity production",
      explanation: "Wind energy is variable because wind speed changes over time so forecasting and grid balancing are important."
    },
    {
      type: "System component",
      question: "A wind turbine generator mainly converts mechanical rotation into ______ energy",
      choices: ["Electrical", "Chemical", "Gravitational", "Sound only"],
      answer: "Electrical",
      hint: "The generator is the part that produces the useful output sent to the grid.",
      scaffold: "Blades rotate first. The generator then changes that motion into what kind of energy",
      explanation: "The rotating shaft drives a generator which converts mechanical energy into electrical energy."
    },
    {
      type: "Application",
      question: "Why are offshore wind farms often productive",
      choices: ["Winds are often stronger and steadier", "Ocean water burns as fuel", "They do not need generators", "They work only at night"],
      answer: "Winds are often stronger and steadier",
      hint: "Compare open sea with cities forests and mountains.",
      scaffold: "Obstacles slow down and disturb wind. Which location has fewer obstacles",
      explanation: "Offshore areas can have stronger steadier winds and fewer physical obstacles than land areas."
    },
    {
      type: "Grid thinking",
      question: "Which issue must engineers consider when adding lots of wind power to a grid",
      choices: ["Intermittency", "Coal mining", "Oil refining", "Plastic melting"],
      answer: "Intermittency",
      hint: "The main issue is that wind is not always available when demand is high.",
      scaffold: "Think about matching supply and demand when the weather changes.",
      explanation: "Wind supply changes with weather so grids need storage forecasting flexible demand or backup generation."
    }
  ]
};
