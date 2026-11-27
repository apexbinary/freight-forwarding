import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { DetailHeader } from "@/components/detail/DetailHeader";
import { TabStrip } from "@/components/detail/TabStrip";
import { RecordSidebar } from "@/components/RecordSidebar";
import {
  addOrganizationAddress,
  addOrganizationContact,
  addOrganizationAccount,
} from "../actions";

export default async function OrganizationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session) notFound();

  const org = await prisma.organization.findFirst({
    where: { id, companyId: session.companyId },
    include: {
      categories: true,
      addresses: true,
      contacts: true,
      accounts: { include: { currency: true } },
      country: true,
      city: true,
    },
  });
  if (!org) notFound();

  const currencies = await prisma.currency.findMany({ orderBy: { code: "asc" } });

  const boundAddAddress = addOrganizationAddress.bind(null, org.id);
  const boundAddContact = addOrganizationContact.bind(null, org.id);
  const boundAddAccount = addOrganizationAccount.bind(null, org.id);

  const generalTab = (
    <div className="grid grid-cols-2 gap-4 text-sm">
      <div>
        <div className="text-text-faint">Primary Type</div>
        <div className="text-text">{org.primaryType ?? "—"}</div>
      </div>
      <div>
        <div className="text-text-faint">Categories</div>
        <div className="text-text">{org.categories.map((c) => c.category).join(", ") || "—"}</div>
      </div>
      <div>
        <div className="text-text-faint">Phone</div>
        <div className="text-text">{org.phone ?? "—"}</div>
      </div>
      <div>
        <div className="text-text-faint">Email</div>
        <div className="text-text">{org.email ?? "—"}</div>
      </div>
      <div>
        <div className="text-text-faint">Website</div>
        <div className="text-text">{org.website ?? "—"}</div>
      </div>
      <div>
        <div className="text-text-faint">GSTIN</div>
        <div className="text-text">{org.gstin ?? "—"}</div>
      </div>
    </div>
  );

  const addressesTab = (
    <div>
      <form action={boundAddAddress} className="mb-4 grid max-w-xl grid-cols-2 gap-2">
        <input name="type" placeholder="Type (e.g. PRIMARY)" />
        <input name="pinCode" placeholder="Pin Code" />
        <input name="line1" placeholder="Address Line 1" className="col-span-2" />
        <input name="line2" placeholder="Address Line 2" className="col-span-2" />
        <input name="stateCode" placeholder="State Code" />
        <input name="gstin" placeholder="GSTIN" />
        <button type="submit" className="col-span-2 w-fit rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Add Address
        </button>
      </form>
      <ul className="space-y-2 text-sm">
        {org.addresses.length === 0 && <li className="text-text-faint">No addresses yet.</li>}
        {org.addresses.map((a) => (
          <li key={a.id} className="rounded-md border border-border-soft bg-bg-1 p-2 text-text">
            <span className="text-text-faint">[{a.type}]</span> {a.line1} {a.line2} {a.stateCode}{" "}
            {a.pinCode}
          </li>
        ))}
      </ul>
    </div>
  );

  const contactsTab = (
    <div>
      <form action={boundAddContact} className="mb-4 grid max-w-xl grid-cols-2 gap-2">
        <input name="name" placeholder="Name *" required className="col-span-2" />
        <input name="designation" placeholder="Designation" />
        <input name="phone" placeholder="Phone" />
        <input name="mobile" placeholder="Mobile" />
        <input name="email" placeholder="Email" type="email" />
        <button type="submit" className="col-span-2 w-fit rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Add Contact
        </button>
      </form>
      <ul className="space-y-2 text-sm">
        {org.contacts.length === 0 && <li className="text-text-faint">No contacts yet.</li>}
        {org.contacts.map((c) => (
          <li key={c.id} className="rounded-md border border-border-soft bg-bg-1 p-2 text-text">
            {c.name} {c.designation && `— ${c.designation}`} · {c.phone ?? c.mobile ?? c.email ?? "—"}
          </li>
        ))}
      </ul>
    </div>
  );

  const accountsTab = (
    <div>
      <form action={boundAddAccount} className="mb-4 flex max-w-xl gap-2">
        <select name="currencyId" required defaultValue="">
          <option value="" disabled>
            Currency…
          </option>
          {currencies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code}
            </option>
          ))}
        </select>
        <input name="coaCode" placeholder="COA Code" className="flex-1" />
        <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Add Account
        </button>
      </form>
      <ul className="space-y-2 text-sm">
        {org.accounts.length === 0 && <li className="text-text-faint">No accounts yet.</li>}
        {org.accounts.map((a) => (
          <li key={a.id} className="rounded-md border border-border-soft bg-bg-1 p-2 text-text">
            {a.currency.code} · {a.coaCode ?? "—"} · {a.status}
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div>
      <DetailHeader
        title={`${org.name} (${org.code})`}
        subtitle={[org.city?.name, org.country?.name].filter(Boolean).join(", ")}
        backHref="/masters/organizations"
        editHref={`/masters/organizations/${org.id}/edit`}
        status={org.status}
      />
      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="flex-1">
          <TabStrip
            tabs={[
              { key: "general", label: "General", content: generalTab },
              { key: "addresses", label: "Addresses", content: addressesTab },
              { key: "contacts", label: "Contacts", content: contactsTab },
              { key: "accounts", label: "Accounts", content: accountsTab },
            ]}
          />
        </div>
        <RecordSidebar
          entityType="Organization"
          entityId={org.id}
          pathname={`/masters/organizations/${org.id}`}
        />
      </div>
    </div>
  );
}
