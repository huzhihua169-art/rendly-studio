import React from "react";
import { EditorialNav } from "@/components/editorial/EditorialNav";
import { EditorialHero } from "@/components/editorial/EditorialHero";
import { EditorialManifesto } from "@/components/editorial/EditorialManifesto";
import { EditorialScrollytelling } from "@/components/editorial/EditorialScrollytelling";
import { EditorialLookbook } from "@/components/editorial/EditorialLookbook";
import { EditorialCraftsmanship } from "@/components/editorial/EditorialCraftsmanship";
import { EditorialFinaleFooter } from "@/components/editorial/EditorialFinaleFooter";

export default function BrandHomePage() {
  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#181A18]">
      <EditorialNav />
      <main>
        <EditorialHero />
        <EditorialManifesto />
        <EditorialScrollytelling />
        <EditorialLookbook />
        <EditorialCraftsmanship />
        <EditorialFinaleFooter />
      </main>
    </div>
  );
}
