type Option = { value: string; label: string };

export function AssignRoleSelect({
  action,
  currentRoleId,
  roles,
}: {
  action: (formData: FormData) => void | Promise<void>;
  currentRoleId: string | null;
  roles: Option[];
}) {
  return (
    <form action={action} className="flex items-center gap-2">
      <select name="roleId" defaultValue={currentRoleId ?? ""} className="text-sm">
        <option value="">Unrestricted (no role)</option>
        {roles.map((r) => (
          <option key={r.value} value={r.value}>
            {r.label}
          </option>
        ))}
      </select>
      <button type="submit" className="rounded-md border border-border px-2 py-1 text-xs text-text hover:bg-bg-2">
        Save
      </button>
    </form>
  );
}
