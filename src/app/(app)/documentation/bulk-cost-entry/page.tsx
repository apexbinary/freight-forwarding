import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { bulkCostEntry } from "../actions";

// 04-reference-field-inventory.md D3 "Bulk Cost Entry" — simplified vs. the
// reference dialog (drops Dr/Cr, PP/CC, Tax Group Code, Prorate Method,
// Ex.Rate — no existing schema home for these). Creates one BookingCharge
// per selected booking.
export default async function BulkCostEntryPage() {
  const session = await getSession();
  if (!session) return null;

  const [bookings, chargeMasters, currencies] = await Promise.all([
    prisma.booking.findMany({
      where: { companyId: session.companyId },
      include: { clientOrg: true },
      orderBy: { enquiryDate: "desc" },
      take: 100,
    }),
    prisma.chargeMaster.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.currency.findMany({ orderBy: { code: "asc" } }),
  ]);

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Bulk Cost Entry</h1>
      <p className="mb-4 text-sm text-text-dim">Enter one cost/sale charge line for more than one shipment or job at once.</p>

      <form action={bulkCostEntry} className="flex max-w-3xl flex-col gap-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Charge *</label>
            <select name="chargeMasterId" required defaultValue="">
              <option value="" disabled>Select…</option>
              {chargeMasters.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Currency *</label>
            <select name="currencyId" required defaultValue="">
              <option value="" disabled>Select…</option>
              {currencies.map((c) => (
                <option key={c.id} value={c.id}>{c.code}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Sale / Cost</label>
            <select name="side" defaultValue="cost">
              <option value="cost">Cost</option>
              <option value="sale">Sale</option>
            </select>
          </div>
          <div className="flex gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs text-text-dim">Qty</label>
              <input name="qty" type="number" step="0.01" defaultValue="1" className="w-20" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-text-dim">Rate</label>
              <input name="rate" type="number" step="0.01" className="w-24" />
            </div>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-text-dim">Jobs / Shipments *</label>
          <div className="max-h-80 overflow-y-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-bg-1 text-text-dim">
                <tr>
                  <th className="px-3 py-2" />
                  <th className="px-3 py-2 font-medium">Reference</th>
                  <th className="px-3 py-2 font-medium">Client</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id} className="border-t border-border-soft">
                    <td className="px-3 py-2">
                      <input type="checkbox" name="bookingIds" value={b.id} className="h-4 w-4" />
                    </td>
                    <td className="px-3 py-2 text-text">{b.jobNo ?? b.shipmentNo ?? b.enquiryNo}</td>
                    <td className="px-3 py-2 text-text-dim">{b.clientOrg.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <button type="submit" className="w-fit rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90">
          Add Charge To Selected
        </button>
      </form>
    </div>
  );
}
