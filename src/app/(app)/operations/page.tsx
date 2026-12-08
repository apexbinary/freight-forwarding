import { ModuleCards } from "@/components/ModuleCards";

export default function OperationsHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Operations</h1>
      <ModuleCards
        items={[
          {
            href: "/operations/carting",
            title: "Carting",
            description: "Cargo/container movements by truck to and from the port or CFS.",
            icon: "ship",
          },
          {
            href: "/operations/container-load-list",
            title: "Container Load List",
            description: "Containers loaded onto a vessel, most recent first.",
            icon: "container",
          },
          {
            href: "/operations/container-load-summary",
            title: "Container Load Plan Summary",
            description: "Loaded containers rolled up by vessel/voyage.",
            icon: "bar-chart",
          },
          {
            href: "/operations/containers",
            title: "Container Operations",
            description: "Loading / unloading / receipt / delivery / carting",
            icon: "container",
          },
          {
            href: "/operations/daily-collection-cfs",
            title: "Daily collection report - CFS",
            description: "Today's container activity at each CFS/terminal.",
            icon: "warehouse",
          },
          {
            href: "/operations/container-movement",
            title: "Export Container Movement",
            description: "Drayage leg per container: Pickup Code to Delivery Code.",
            icon: "map",
          },
          {
            href: "/operations/dashboard",
            title: "Operation Dashboard",
            description: "Open Job Status: KPI status per job.",
            icon: "bar-chart",
          },
          {
            href: "/operations/dashboard-job-status-wise",
            title: "Operations Dashboard Based on Job Status Wise",
            description: "Job counts by Job Status, as cards.",
            icon: "bar-chart",
          },
          {
            href: "/operations/outstanding-cargo",
            title: "Outstanding Cargo Summary Report",
            description: "Jobs not yet Delivered or Closed, grouped by department.",
            icon: "clipboard",
          },
          {
            href: "/operations/pending-cargo-export",
            title: "Pending Cargo Report Export",
            description: "Export jobs with no cargo receipt or loading logged yet.",
            icon: "search",
          },
          {
            href: "/operations/pending-cargo-import",
            title: "Pending Cargo Report Import",
            description: "Import jobs with no unloading or delivery logged yet.",
            icon: "search",
          },
          {
            href: "/operations/carting-by-pod",
            title: "Sector/POD Wise Carting Report",
            description: "Carting activity counts grouped by Port of Discharge.",
            icon: "map",
          },
          {
            href: "/operations/track-trace",
            title: "Track-Trace",
            description: "Search by Job/Shipment/Container No.",
            icon: "radar",
          },
        ]}
      />
    </div>
  );
}
