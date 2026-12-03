import { EditorialBoard } from "@/components/EditorialBoard";
import { LeftConfigPanel } from "@/components/LeftConfigPanel";
import { RightBomPanel } from "@/components/RightBomPanel";

export default function HomePage() {
  return (
    <div className="min-h-screen lg:h-screen w-full overflow-x-hidden lg:overflow-hidden flex flex-col lg:flex-row bg-[#F6F1E7] text-[#24211E]">
      <LeftConfigPanel />
      <EditorialBoard />
      <RightBomPanel />
    </div>
  );
}
