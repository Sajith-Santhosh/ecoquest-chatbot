const UI_TO_API = {
  solar: "solar",
  wind: "wind",
  hydro: "hydro",
  geo: "geothermal"
};

const API_TO_UI = {
  solar: "solar",
  wind: "wind",
  hydro: "hydro",
  geothermal: "geo"
};

export function toApiTopicId(uiTopicId) {
  return UI_TO_API[uiTopicId] ?? uiTopicId;
}

export function fromApiTopicId(apiTopicId) {
  return API_TO_UI[apiTopicId] ?? apiTopicId;
}
