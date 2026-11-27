import { ModuleCards } from "@/components/ModuleCards";

export default function OperationsHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Operations</h1>
      <ModuleCards
        items={[
          { href: "/operations/containers", title: "Container Operations", description: "Loading / unloading / receipt / delivery" },
          { href: "/operations/track-trace", title: "Track-Trace", description: "Search by Job/Shipment/Container No." },
          { href: "/operations/dashboard", title: "Operation Dashboard" },
        ]}
      />
    </div>
  );
}
