import { uploadContainerNos } from "../actions";

// 04-reference-field-inventory.md D8 "Container No. Upload" — simplified
// from the reference app's 3-step Excel-upload wizard to a single paste-box
// (same two-input-style convention already used elsewhere in this app).
export default function ContainerNoUploadPage() {
  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Container No. Upload</h1>
      <p className="mb-4 text-sm text-text-dim">
        Paste one row per line: <code>jobNo,containerNo,sealNo,isoCode</code> (sealNo and isoCode optional).
      </p>

      <form action={uploadContainerNos} className="flex max-w-xl flex-col gap-2">
        <textarea name="rows" rows={10} placeholder="JOB2600001,MSKU1234567,SEAL001,40HC" className="font-mono text-xs" />
        <button type="submit" className="w-fit rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Upload
        </button>
      </form>
    </div>
  );
}
