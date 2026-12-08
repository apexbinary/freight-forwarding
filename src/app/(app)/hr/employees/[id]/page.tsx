import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { DetailHeader } from "@/components/detail/DetailHeader";
import { TabStrip } from "@/components/detail/TabStrip";
import { EmployeeFormModal } from "@/components/hr/EmployeeFormModal";
import { updateEmployee } from "../../actions";
import {
  addEmployeeEducation,
  addEmployeeAddress,
  addEmployeeDocument,
  addEmployeeExperience,
  addEmployeeAccount,
  addEmployeeBank,
} from "../../actions";

const DOCUMENT_TYPES = [
  "BANK_ACCOUNT",
  "CONTRACT_NO",
  "EXPORTER_NO",
  "HEALTH_CARD",
  "ID_CARD",
  "ISO_CODE",
  "LICENSE",
  "LABOUR_CARD",
  "PAN",
  "PASSPORT",
  "PF",
  "REGISTRATION",
  "SERVICE_TAX",
  "VISA",
] as const;

function fmtDate(d: Date | null | undefined) {
  return d ? d.toLocaleDateString() : "—";
}

export default async function EmployeeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session) notFound();

  const employee = await prisma.employee.findFirst({
    where: { id, companyId: session.companyId },
    include: {
      branch: true,
      educations: { orderBy: { createdAt: "desc" } },
      addresses: { orderBy: { createdAt: "desc" } },
      documents: { orderBy: { createdAt: "desc" } },
      experiences: { orderBy: { createdAt: "desc" } },
      accounts: { include: { currency: true, createdBy: true, updatedBy: true }, orderBy: { createdAt: "desc" } },
      banks: { include: { currency: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!employee) notFound();

  const [branches, allEmployees, currencies] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.employee.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.currency.findMany({ orderBy: { code: "asc" } }),
  ]);

  const boundUpdateEmployee = updateEmployee.bind(null, employee.id);
  const boundAddEducation = addEmployeeEducation.bind(null, employee.id);
  const boundAddAddress = addEmployeeAddress.bind(null, employee.id);
  const boundAddDocument = addEmployeeDocument.bind(null, employee.id);
  const boundAddExperience = addEmployeeExperience.bind(null, employee.id);
  const boundAddAccount = addEmployeeAccount.bind(null, employee.id);
  const boundAddBank = addEmployeeBank.bind(null, employee.id);

  const generalTab = (
    <div className="grid grid-cols-2 gap-4 text-sm">
      <div>
        <div className="text-text-faint">Branch</div>
        <div className="text-text">{employee.branch?.name ?? "—"}</div>
      </div>
      <div>
        <div className="text-text-faint">Designation</div>
        <div className="text-text">{employee.designation ?? "—"}</div>
      </div>
      <div>
        <div className="text-text-faint">Department</div>
        <div className="text-text">{employee.department ?? "—"}</div>
      </div>
      <div>
        <div className="text-text-faint">Email</div>
        <div className="text-text">{employee.email ?? "—"}</div>
      </div>
      <div>
        <div className="text-text-faint">Mobile</div>
        <div className="text-text">{employee.phone ?? "—"}</div>
      </div>
      <div>
        <div className="text-text-faint">Join Date</div>
        <div className="text-text">{fmtDate(employee.joiningDate)}</div>
      </div>
    </div>
  );

  const educationTab = (
    <div>
      <form action={boundAddEducation} className="mb-4 grid max-w-2xl grid-cols-2 gap-2 sm:grid-cols-4">
        <input name="course" placeholder="Course" />
        <input name="institute" placeholder="Institute" />
        <input name="passedOutYear" type="number" placeholder="Passed Out Year" />
        <input name="completionStatus" placeholder="Completion Status" />
        <input name="percentage" type="number" step="0.01" placeholder="Percentage" />
        <input name="courseDescription" placeholder="Course Description" className="col-span-2" />
        <input name="remarks" placeholder="Remarks" className="col-span-2" />
        <button type="submit" className="col-span-2 w-fit rounded-md bg-accent px-3 py-1.5 text-sm text-white sm:col-span-4">
          Add Education
        </button>
      </form>
      <ul className="space-y-2 text-sm">
        {employee.educations.length === 0 && <li className="text-text-faint">No education history yet.</li>}
        {employee.educations.map((e) => (
          <li key={e.id} className="rounded-md border border-border-soft bg-bg-1 p-2 text-text">
            {e.course ?? "—"} — {e.institute ?? "—"} ({e.passedOutYear ?? "—"}) · {e.completionStatus ?? "—"}
            {e.percentage != null && ` · ${e.percentage.toString()}%`}
          </li>
        ))}
      </ul>
    </div>
  );

  const addressTab = (
    <div>
      <form action={boundAddAddress} className="mb-4 grid max-w-2xl grid-cols-2 gap-2 sm:grid-cols-4">
        <input name="buildingName" placeholder="Building Name" />
        <input name="doorNo" placeholder="Door No" />
        <input name="street" placeholder="Street" className="col-span-2" />
        <input name="territoryArea" placeholder="Territory / Area" />
        <input name="city" placeholder="City" />
        <input name="zoneState" placeholder="Zone / State" />
        <input name="zipPostal" placeholder="Zip / Postal" />
        <input name="country" placeholder="Country" />
        <input name="mobile" placeholder="Mobile" />
        <input name="phone" placeholder="Phone" />
        <input name="email" type="email" placeholder="Email" />
        <input name="latitude" type="number" step="0.000001" placeholder="Latitude" />
        <input name="longitude" type="number" step="0.000001" placeholder="Longitude" />
        <input name="remarks" placeholder="Remarks" className="col-span-2" />
        <button type="submit" className="col-span-2 w-fit rounded-md bg-accent px-3 py-1.5 text-sm text-white sm:col-span-4">
          Add Address
        </button>
      </form>
      <ul className="space-y-2 text-sm">
        {employee.addresses.length === 0 && <li className="text-text-faint">No addresses yet.</li>}
        {employee.addresses.map((a) => (
          <li key={a.id} className="rounded-md border border-border-soft bg-bg-1 p-2 text-text">
            {[a.buildingName, a.doorNo, a.street, a.territoryArea, a.city, a.zoneState, a.zipPostal, a.country]
              .filter(Boolean)
              .join(", ") || "—"}
            {" · "}
            {a.mobile ?? a.phone ?? a.email ?? "—"}
          </li>
        ))}
      </ul>
    </div>
  );

  const documentsTab = (
    <div>
      <form action={boundAddDocument} className="mb-4 grid max-w-2xl grid-cols-2 gap-2 sm:grid-cols-4">
        <select name="type" required defaultValue="">
          <option value="" disabled>
            Type…
          </option>
          {DOCUMENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.replaceAll("_", " ")}
            </option>
          ))}
        </select>
        <input name="code" placeholder="Code" />
        <input name="name" placeholder="Name" />
        <input name="documentNo" placeholder="Document No" />
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Date</label>
          <input name="date" type="date" />
        </div>
        <input name="authorityName" placeholder="Authority Name" />
        <input name="placeOfIssue" placeholder="Place of Issue" />
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Date of Issue</label>
          <input name="dateOfIssue" type="date" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Date of Expiry</label>
          <input name="dateOfExpiry" type="date" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Received Date</label>
          <input name="receivedDate" type="date" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Sent Date</label>
          <input name="sentDate" type="date" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Image Upload</label>
          <input name="imageUpload" type="file" accept="image/*" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Upload Document</label>
          <input name="documentUpload" type="file" />
        </div>
        <input name="remarks" placeholder="Remarks" className="col-span-2" />
        <button type="submit" className="col-span-2 w-fit rounded-md bg-accent px-3 py-1.5 text-sm text-white sm:col-span-4">
          Add Document
        </button>
      </form>
      <ul className="space-y-2 text-sm">
        {employee.documents.length === 0 && <li className="text-text-faint">No documents yet.</li>}
        {employee.documents.map((d) => (
          <li key={d.id} className="rounded-md border border-border-soft bg-bg-1 p-2 text-text">
            <span className="text-text-faint">[{d.type.replaceAll("_", " ")}]</span> {d.name ?? d.code ?? "—"}{" "}
            {d.documentNo && `· ${d.documentNo}`}
            {d.dateOfExpiry && ` · Expires ${fmtDate(d.dateOfExpiry)}`}
            {(d.imageUrl || d.documentUrl) && (
              <span className="ml-2">
                {d.imageUrl && (
                  <a href={d.imageUrl} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                    Image
                  </a>
                )}
                {d.imageUrl && d.documentUrl && " · "}
                {d.documentUrl && (
                  <a href={d.documentUrl} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                    Document
                  </a>
                )}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );

  const experienceTab = (
    <div>
      <form action={boundAddExperience} className="mb-4 grid max-w-2xl grid-cols-2 gap-2 sm:grid-cols-4">
        <input name="companyName" placeholder="Company Name" />
        <input name="designation" placeholder="Designation" />
        <input name="department" placeholder="Department" />
        <input name="natureOfJob" placeholder="Nature of Job" />
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">From</label>
          <input name="fromDate" type="date" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">To</label>
          <input name="toDate" type="date" />
        </div>
        <input name="reasonForRelieving" placeholder="Reason for Relieving" className="col-span-2" />
        <input name="remarks" placeholder="Remarks" className="col-span-2" />
        <button type="submit" className="col-span-2 w-fit rounded-md bg-accent px-3 py-1.5 text-sm text-white sm:col-span-4">
          Add Experience
        </button>
      </form>
      <ul className="space-y-2 text-sm">
        {employee.experiences.length === 0 && <li className="text-text-faint">No work experience yet.</li>}
        {employee.experiences.map((ex) => (
          <li key={ex.id} className="rounded-md border border-border-soft bg-bg-1 p-2 text-text">
            {ex.companyName ?? "—"} — {ex.designation ?? "—"} ({ex.department ?? "—"}) · {fmtDate(ex.fromDate)} to{" "}
            {fmtDate(ex.toDate)}
          </li>
        ))}
      </ul>
    </div>
  );

  const accountTab = (
    <div>
      <form action={boundAddAccount} className="mb-4 flex max-w-2xl flex-wrap gap-2">
        <input name="coaCode" placeholder="Account / COA" />
        <select name="currencyId" defaultValue="">
          <option value="">Currency…</option>
          {currencies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code}
            </option>
          ))}
        </select>
        <select name="status" defaultValue="ACTIVE">
          <option value="ACTIVE">Active</option>
          <option value="INVALID">Invalid</option>
          <option value="BLOCK">Block</option>
        </select>
        <input name="remarks" placeholder="Remarks" className="flex-1" />
        <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Add Account
        </button>
      </form>
      <ul className="space-y-2 text-sm">
        {employee.accounts.length === 0 && <li className="text-text-faint">No accounts yet.</li>}
        {employee.accounts.map((a) => (
          <li key={a.id} className="rounded-md border border-border-soft bg-bg-1 p-2 text-text">
            {a.coaCode ?? "—"} · {a.currency?.code ?? "—"} · {a.status}
            <div className="text-xs text-text-faint">
              Created {a.createdAt.toLocaleString()} by {a.createdBy?.displayName ?? "—"} · Updated{" "}
              {a.updatedAt.toLocaleString()} by {a.updatedBy?.displayName ?? "—"}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );

  const bankTab = (
    <div>
      <form action={boundAddBank} className="mb-4 grid max-w-2xl grid-cols-2 gap-2 sm:grid-cols-4">
        <input name="bankName" placeholder="Bank Name" />
        <input name="bankBranch" placeholder="Bank Branch" />
        <input name="address1" placeholder="Address 1" />
        <input name="address2" placeholder="Address 2" />
        <input name="chequeAccountHolderName" placeholder="Account Holder Name in Cheque" className="col-span-2" />
        <input name="accountHolderFullName" placeholder="Account Holder Full Name" className="col-span-2" />
        <input name="accountNo" placeholder="Account No" />
        <select name="accountType" defaultValue="">
          <option value="">Account Type…</option>
          <option value="SAVINGS">Savings</option>
          <option value="CURRENT">Current</option>
        </select>
        <select name="virtualAccount" defaultValue="false">
          <option value="false">Virtual Account: No</option>
          <option value="true">Virtual Account: Yes</option>
        </select>
        <select name="currencyId" defaultValue="">
          <option value="">Currency…</option>
          {currencies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code}
            </option>
          ))}
        </select>
        <input name="swiftCode" placeholder="Swift Code" />
        <input name="ifscCode" placeholder="IFSC Code" />
        <input name="ibanCode" placeholder="IBAN Code" />
        <input name="country" placeholder="Country" />
        <select name="status" defaultValue="ACTIVE">
          <option value="ACTIVE">Active</option>
          <option value="INVALID">Invalid</option>
          <option value="BLOCK">Block</option>
        </select>
        <input name="remarks" placeholder="Remarks" className="col-span-2" />
        <button type="submit" className="col-span-2 w-fit rounded-md bg-accent px-3 py-1.5 text-sm text-white sm:col-span-4">
          Add Bank
        </button>
      </form>
      <ul className="space-y-2 text-sm">
        {employee.banks.length === 0 && <li className="text-text-faint">No bank records yet.</li>}
        {employee.banks.map((b) => (
          <li key={b.id} className="rounded-md border border-border-soft bg-bg-1 p-2 text-text">
            {b.bankName ?? "—"} — {b.bankBranch ?? "—"} · {b.accountNo ?? "—"} ({b.accountType ?? "—"}) ·{" "}
            {b.currency?.code ?? "—"} · {b.status}
            {b.virtualAccount && " · Virtual"}
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div>
      <DetailHeader
        title={`${employee.name} (${employee.employeeCode})`}
        subtitle={[employee.designation, employee.department].filter(Boolean).join(" · ")}
        backHref="/hr/employees"
        status={employee.status}
        editSlot={
          <EmployeeFormModal
            mode="edit"
            action={boundUpdateEmployee}
            triggerLabel="Edit"
            triggerClassName="rounded-md border border-border px-3 py-1.5 text-sm text-text hover:bg-bg-2"
            editingCode
            branches={branches.map((b) => ({ value: b.id, label: b.name }))}
            departmentHeadOptions={allEmployees.filter((o) => o.id !== employee.id).map((o) => ({ value: o.id, label: o.name }))}
            initialValues={{
              employeeCode: employee.employeeCode,
              name: employee.name,
              branchId: employee.branchId,
              status: employee.status,
              displayName: employee.displayName,
              employeeType: employee.employeeType,
              employmentStatus: employee.employmentStatus,
              designation: employee.designation,
              department: employee.department,
              departmentHeadId: employee.departmentHeadId,

              firstName: employee.firstName,
              middleName: employee.middleName,
              lastName: employee.lastName,
              dateOfBirth: employee.dateOfBirth?.toISOString().slice(0, 10),
              email: employee.email,
              phone: employee.phone,
              phoneNo: employee.phoneNo,
              personalWebsite: employee.personalWebsite,
              gender: employee.gender,
              maritalStatus: employee.maritalStatus,
              nationality: employee.nationality,

              annualLeaveDays: employee.annualLeaveDays ?? "",
              casualLeaveDays: employee.casualLeaveDays ?? "",
              emergencyLeaveDays: employee.emergencyLeaveDays ?? "",
              sickLeaveDays: employee.sickLeaveDays ?? "",
              otherLeaveDays: employee.otherLeaveDays ?? "",

              officeMobileNo: employee.officeMobileNo,
              officePhoneNo: employee.officePhoneNo,
              officeEmailId: employee.officeEmailId,
              joiningDate: employee.joiningDate?.toISOString().slice(0, 10),
              grade: employee.grade,
              molId: employee.molId,
              bankRoutingCode: employee.bankRoutingCode,
              ibanNo: employee.ibanNo,
              uanNo: employee.uanNo,
              panNo: employee.panNo,
              bankName: employee.bankName,
              bankAccountName: employee.bankAccountName,
              remarks: employee.remarks,
            }}
          />
        }
      />

      <TabStrip
        tabs={[
          { key: "general", label: "General", content: generalTab },
          { key: "education", label: "Education Details", content: educationTab },
          { key: "address", label: "Address", content: addressTab },
          { key: "documents", label: "Documents", content: documentsTab },
          { key: "experience", label: "Work Experience", content: experienceTab },
          { key: "account", label: "Account Details", content: accountTab },
          { key: "bank", label: "Bank", content: bankTab },
        ]}
      />
    </div>
  );
}
