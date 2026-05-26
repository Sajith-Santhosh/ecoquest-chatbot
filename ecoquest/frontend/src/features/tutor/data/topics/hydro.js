export const hydroTopic = {
  id: "hydro",
  title: "Hydropower",
  shortTitle: "Hydro",
  emoji: "💧",
  mascot: "🐢",
  accent: "blue",
  lessonColor: "bg-blue-500",
  gradient: "from-blue-100 via-indigo-50 to-cyan-100",
  border: "border-blue-300",
  prompt: "Hydropower uses moving water and height difference to generate electricity",
  intro: "Hydropower converts water energy into electricity using turbines and generators. This module focuses on head flow rate dams pumped storage grid support and ecosystem impact.",
  badge: "Hydro Systems Thinker",
  guidedHint: "Think about both water height and water flow. Both can affect how much energy is available.",
  conceptCheck: "Why can pumped storage hydropower be compared to a battery",
  recap: [
    "Hydropower output depends on flow rate and head",
    "Water spins turbines which drive generators",
    "Dams can store water and control flow",
    "Pumped storage helps balance electricity demand",
    "Large dams can affect fish sediment river flow and communities"
  ],
  example: "A pumped storage plant pumps water uphill when electricity is cheap or abundant then releases it downhill later to generate electricity when demand is high.",
  hardQuestion: "How do water head and flow rate influence electrical power output in a hydropower plant",
  questions: [
    {
      type: "Key concept",
      question: "In hydropower the height difference between upstream and downstream water levels is called",
      choices: ["Head", "Voltage", "Torque", "Frequency"],
      answer: "Head",
      hint: "It describes vertical height not electrical pressure.",
      scaffold: "Hydropower depends on falling water. What name is used for the height of that fall",
      explanation: "Head is the vertical height difference that helps determine how much energy the water can deliver."
    },
    {
      type: "Application",
      question: "Pumped storage hydropower can help store energy for later use",
      choices: ["True", "False"],
      answer: "True",
      hint: "Think of water being moved uphill when extra electricity is available.",
      scaffold: "If water is pumped to a higher reservoir it gains potential energy. What can happen later",
      explanation: "Pumped storage moves water to a higher reservoir when extra electricity is available and releases it later to generate power."
    },
    {
      type: "System component",
      question: "Hydropower plants use a ______ to convert water flow into rotation",
      choices: ["Turbine", "Photovoltaic cell", "Compressor", "Boiler only"],
      answer: "Turbine",
      hint: "This component spins when fluid flows through it.",
      scaffold: "Water pushes blades. What machine has blades that rotate",
      explanation: "Water pushes turbine blades which rotate and drive a generator."
    },
    {
      type: "Tradeoff",
      question: "Which environmental concern can be linked with large dams",
      choices: ["Fish migration disruption", "No land use change", "More sunlight", "Higher oxygen production by turbines"],
      answer: "Fish migration disruption",
      hint: "Think about how a dam changes a river pathway.",
      scaffold: "If a river is blocked what living things might struggle to move upstream or downstream",
      explanation: "Large dams can change river flow block fish movement trap sediment and affect local ecosystems."
    },
    {
      type: "Power output",
      question: "Which factor directly increases hydropower potential along with flow rate",
      choices: ["Greater head", "Less gravity", "Lower water level difference", "No turbine"],
      answer: "Greater head",
      hint: "More height difference means more gravitational potential energy.",
      scaffold: "Compare water falling from a small height and a large height. Which can release more energy",
      explanation: "More head means more gravitational potential energy is available for conversion into electricity."
    }
  ]
};
