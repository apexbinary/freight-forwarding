import { uploadContainerTransport } from "../actions";

// 04-reference-field-inventory.md D9 "Container Transport Upload" —
// simplified to a paste-box; posts to an auto-ensured "Container Transport"
// charge master (no dedicated driver/vehicle field exists elsewhere in the
// schema, so driver name + container no. land in BookingCharge.remarks).
export default function ContainerTransportUploadPage() {
  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Container Transport Upload</h1>
      <p className="mb-4 text-sm text-text-dim">
        Paste one row per line: <code>jobNo,containerNo,driverName,amount,currencyCode</code> (currencyCode defaults
        to INR).
      </p>

      <form action={uploadContainerTransport} className="flex max-w-xl flex-col gap-2">
        <textarea name="rows" rows={10} placeholder="JOB2600001,MSKU1234567,Ravi Kumar,1500,INR" className="font-mono text-xs" />
        <button type="submit" className="w-fit rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Upload
        </button>
      </form>
    </div>
  );
}
