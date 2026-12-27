
import TestSession from "../components/TestSession";
import { middleQuestions } from "../data/middleQuestions";

export default function MiddleTest({ student }) {
  return (
    <TestSession
      student={student}
      questions={middleQuestions}
    />
  );
}
