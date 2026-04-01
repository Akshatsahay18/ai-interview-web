import CreateSessionForm from "@/components/recruiter/CreateSessionForm";

export default function NewSessionPage() {
  return (
    <div className="p-8 max-w-2xl mx-auto">
      <div className="mb-10 pb-8 border-b border-[#1c1c1c]">
        <p className="text-xs font-mono text-[#333] uppercase tracking-widest mb-2">
          Recruiter
        </p>
        <h1 className="text-4xl font-extrabold text-[#f2f2f2]">
          New Session
        </h1>
        <p className="text-sm text-[#444] mt-2">
          Set up coding questions for candidates.
        </p>
      </div>
      <CreateSessionForm />
    </div>
  );
}
