import { DEMO_PROBLEMS } from "@/lib/domain/problems";
import { Tutor } from "./tutor";

export default function Home() {
  return <Tutor demoProblemIds={DEMO_PROBLEMS.map((p) => p.id)} />;
}
