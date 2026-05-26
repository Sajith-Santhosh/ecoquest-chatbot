export function isAnswerCorrect(userAnswer, correctAnswer) {
  const normalizedAnswer = userAnswer.toLowerCase().trim();
  const normalizedCorrect = correctAnswer.toLowerCase().trim();
  return (
    normalizedAnswer === normalizedCorrect ||
    normalizedAnswer.includes(normalizedCorrect)
  );
}
