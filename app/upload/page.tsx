import { UploadForm } from "./upload-form";

export default function UploadPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-4xl font-bold tracking-tight">Upload your course</h1>
      <p className="mt-3 max-w-[60ch] text-lg text-muted-foreground">
        Add your lecture slides and at least one past paper. Percy maps what&apos;s taught against what&apos;s tested, then writes practice
        questions in your professor&apos;s style.
      </p>
      <UploadForm />
    </div>
  );
}
