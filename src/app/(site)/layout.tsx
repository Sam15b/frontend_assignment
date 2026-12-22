import { Header } from "@/components/site/Header";
import { RequireAuth } from "@/components/site/RequireAuth";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <RequireAuth>
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
    </RequireAuth>
  );
}
