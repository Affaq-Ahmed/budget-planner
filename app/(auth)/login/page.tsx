import { LoginForm } from "@/modules/auth";

interface PageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginPage({ searchParams }: PageProps) {
  const { next } = await searchParams;
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Sign in</h2>
        <p className="text-sm text-muted-foreground">Welcome back.</p>
      </div>
      <LoginForm next={next} />
    </div>
  );
}
