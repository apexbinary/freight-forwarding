"use client";

export function DeleteEmployeeButton({ id, action }: { id: string; action: (id: string) => Promise<void> }) {
  const boundDelete = action.bind(null, id);
  return (
    <form
      action={boundDelete}
      onSubmit={(e) => {
        if (!confirm("Delete this employee record?")) e.preventDefault();
      }}
    >
      <button type="submit" className="text-danger hover:underline">
        Delete
      </button>
    </form>
  );
}
