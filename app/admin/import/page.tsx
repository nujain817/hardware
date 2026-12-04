import { requireAdmin } from "@/lib/admin-guard";
import { ImportForm } from "@/components/admin/import-form";

export default async function ImportPage() {
  await requireAdmin();
  return (
    <div className="max-w-[900px]">
      <p className="text-muted mb-8">
        Upload the morning Products Excel. You&apos;ll see what will change first; nothing goes live until you press Apply.
        Products missing from the file are hidden (kept for old orders). Stock on the website = Excel stock minus orders not yet dispatched.
      </p>
      <ImportForm />
    </div>
  );
}
