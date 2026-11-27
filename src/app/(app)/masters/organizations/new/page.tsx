import { OrganizationForm } from "@/components/masters/OrganizationForm";
import { createOrganization } from "../actions";

export default function NewOrganizationPage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Create Organization</h1>
      <OrganizationForm action={createOrganization} />
    </div>
  );
}
