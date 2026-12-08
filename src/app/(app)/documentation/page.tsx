import { ModuleCards } from "@/components/ModuleCards";

export default function DocumentationHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Documentation</h1>
      <ModuleCards
        items={[
          { href: "/documentation/jobs", title: "All Jobs", description: "Master jobs (MBL)", icon: "ship" },
          {
            href: "/documentation/boe-dashboard",
            title: "BOE Dashboard",
            description: "BOE details, claim dates, and open jobs with customer outstanding ageing.",
            icon: "scale",
          },
          {
            href: "/documentation/bulk-cost-entry",
            title: "Bulk Cost Entry",
            description: "Enter cost for more than one shipment or job at once.",
            icon: "money",
          },
          {
            href: "/documentation/ccn-edi",
            title: "CCN FWB/FHL EDI Job List",
            description: "Singapore Customs FWB/FHL EDI for Listed Master/House jobs.",
            icon: "file-signature",
          },
          {
            href: "/documentation/cgm-edi",
            title: "CGM EDI Vessel List",
            description: "Download CGM EDI for multiple jobs by vessel and voyage.",
            icon: "ship",
          },
          {
            href: "/documentation/cargo-tracking-air",
            title: "Cargo Tracking - Air",
            description: "Track with MAWB No.",
            icon: "radar",
          },
          {
            href: "/documentation/charge-templates",
            title: "Charge Template List",
            description: "Predefined charge sets, applied to a booking in one action.",
            icon: "receipt",
          },
          {
            href: "/documentation/container-no-upload",
            title: "Container No. Upload",
            description: "Paste-upload container numbers for jobs.",
            icon: "container",
          },
          {
            href: "/documentation/container-transport-upload",
            title: "Container Transport Upload",
            description: "Paste-upload container handling/driver charges.",
            icon: "container",
          },
          {
            href: "/documentation/jobs?department=AIR_EXPORT",
            title: "Export-Air",
            description: "Air export jobs list.",
            icon: "ship",
          },
          {
            href: "/documentation/ial-edi",
            title: "IAL EDI Job List",
            description: "India ICEGATE EDI, one job at a time.",
            icon: "file-signature",
          },
          {
            href: "/documentation/job-download",
            title: "Job Download",
            description: "Transfer a job from one branch to another.",
            icon: "database",
          },
          {
            href: "/documentation/ai-extraction",
            title: "MBL & HBL Analyzer (AI)",
            description: "Two-document cross-check and discrepancy analysis.",
            icon: "scan",
          },
          {
            href: "/documentation/payment-requests",
            title: "Payment Request Monitor",
            description: "Approve payment requests and generate payment vouchers.",
            icon: "credit-card",
          },
          {
            href: "/documentation/jobs?department=SEA_EXPORT_FCL",
            title: "Sea Export-FCL",
            description: "Sea export FCL jobs list.",
            icon: "ship",
          },
          {
            href: "/documentation/jobs?department=LCL_EXPORT",
            title: "Sea Export-LCL",
            description: "Sea export LCL jobs list.",
            icon: "ship",
          },
          {
            href: "/documentation/truck-position-upload",
            title: "Truck Position Upload",
            description: "Paste-upload truck position pings per job.",
            icon: "map",
          },
          {
            href: "/documentation/update-do-closed-job",
            title: "Update DO - Closed Job",
            description: "Update DO No., DO Date, and DO Status for closed export jobs.",
            icon: "clipboard",
          },
          {
            href: "/documentation/voucher-batch-processing",
            title: "Voucher Batch Processing",
            description: "Bulk voucher status change in one click.",
            icon: "receipt",
          },
          {
            href: "/documentation/reports",
            title: "Reports - Docs",
            description: "Jobs List, ETA/ETD Followup, Container Activity, and more.",
            icon: "clipboard",
          },
        ]}
      />
    </div>
  );
}
