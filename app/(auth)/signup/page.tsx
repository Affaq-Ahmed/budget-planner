import { SignupForm } from "@/modules/auth";

export default function SignupPage() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Create your account</h2>
        <p className="text-sm text-muted-foreground">Takes under a minute.</p>
      </div>
      <SignupForm />
    </div>
  );
}
