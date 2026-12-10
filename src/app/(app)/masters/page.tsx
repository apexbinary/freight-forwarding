import { ModuleCards } from "@/components/ModuleCards";
import { MASTER_REGISTRY } from "@/lib/masters/registry";

export default function MastersHomePage() {
  const items = [
    {
      href: "/masters/organizations",
      title: "Organizations",
      description: "Clients, vendors, agents, carriers",
      icon: "building" as const,
    },
    ...Object.values(MASTER_REGISTRY).map((def) => ({
      href: `/masters/${def.key}`,
      title: def.pluralLabel,
      description: `Manage ${def.pluralLabel.toLowerCase()}`,
      icon: "database" as const,
    })),
    {
      href: "/masters/blocked-organizations",
      title: "Blocked Organization List",
      description: "View, manage, and delete blocked organizations as needed.",
      icon: "shield" as const,
    },
    {
      href: "/masters/notification-history",
      title: "WhatsApp SMS History",
      description: "View and maintain WhatsApp and Email notification history.",
      icon: "headset" as const,
    },
    {
      href: "/masters/attachments-search",
      title: "Attachments Search",
      description: "Maintain all the job & shipment related documents.",
      icon: "file-text" as const,
    },
    {
      href: "/masters/address-search",
      title: "Address Search",
      description: "Maintain address details for all the master address.",
      icon: "map" as const,
    },
    {
      href: "/masters/contacts-search",
      title: "Contacts Search",
      description: "Maintain contacts details for all the masters.",
      icon: "book-user" as const,
    },
    {
      href: "/masters/favorites",
      title: "Favorites",
      description: "Favorites maintains the user's bookmarks.",
      icon: "search" as const,
    },
    {
      href: "/masters/notifications",
      title: "Notifications",
      description: "Maintain notification messages between team members.",
      icon: "headset" as const,
    },
    {
      href: "/masters/custom-report-master",
      title: "Custom Report Master",
      description: "Maintain custom report alignment and column details.",
      icon: "bar-chart" as const,
    },
  ];

  const sortedItems = [...items].sort((a, b) => a.title.localeCompare(b.title));

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Masters</h1>
      <ModuleCards items={sortedItems} />
    </div>
  );
}
