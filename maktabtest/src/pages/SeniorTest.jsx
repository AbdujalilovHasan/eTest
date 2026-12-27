
import TestSession from "../components/TestSession";
import { seniorQuestions } from "../data/seniorQuestions";

export default function SeniorTest({ student }) {
  return (
    <TestSession
      student={student}
      questions={seniorQuestions}
    />
  );
}
