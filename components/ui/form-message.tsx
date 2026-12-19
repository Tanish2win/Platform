export function FormMessage({ error, success }: { error?: string; success?: string }) {
  if (!error && !success) return null;
  return (
    <p role={error ? "alert" : "status"}
       className={`rounded-lg border px-3 py-2 text-sm ${error ? "border-danger text-danger" : "border-success text-success"}`}>
      {error ?? success}
    </p>
  );
}
