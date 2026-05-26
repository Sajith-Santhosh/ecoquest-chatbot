import { topicIcons } from "../topicIcons";
import { solarTopic } from "./solar";
import { windTopic } from "./wind";
import { hydroTopic } from "./hydro";
import { geoTopic } from "./geo";

const rawTopics = [solarTopic, windTopic, hydroTopic, geoTopic];

export const topics = rawTopics.map((topic) => ({
  ...topic,
  icon: topicIcons[topic.id]
}));

export function getTopicById(id) {
  return topics.find((topic) => topic.id === id);
}
