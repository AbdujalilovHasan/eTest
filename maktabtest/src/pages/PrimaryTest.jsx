
import TestSession from "../components/TestSession";
import { primaryQuestions } from "../data/primaryQuestions";

export default function PrimaryTest({ student }) {
  return (
    <TestSession
      student={student}
      questions={primaryQuestions}
    />
  );
}
