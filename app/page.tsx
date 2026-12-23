import { DEMO_PROBLEMS } from "@/lib/domain/demoProblems";
import { Tutor } from "./tutor";

export default function Home() {
  return <Tutor demoProblemIds={DEMO_PROBLEMS.map((p) => p.id)} />;
}
