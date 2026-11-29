import { ModuleCards } from "@/components/ModuleCards";

export default function DocumentationHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Documentation</h1>
      <ModuleCards
        items={[
          { href: "/documentation/jobs", title: "All Jobs", description: "Master jobs (MBL)", icon: "ship" },
          {
            href: "/documentation/ai-extraction",
            title: "AI Document Extraction",
            description: "HBL/HAWB/MBL upload & analysis",
            icon: "scan",
          },
        ]}
      />
    </div>
  );
}
