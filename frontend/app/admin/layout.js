import AdminShell from "@/components/admin/AdminShell";

export const metadata = {
  title: "Admin | E.",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }) {
  return (
    <>
      {/*
        Compiled standalone by the Tailwind CLI (see package.json's "admin:css" script) into a
        plain static file, served from /public and linked here as a real <link> tag - deliberately
        NOT a JS `import "./admin-tailwind.css"`, which would route it through Next's single
        project-wide PostCSS pipeline and affect every other stylesheet (that's exactly what broke
        the storefront's main.scss build the first time this was wired up: Tailwind's PostCSS
        plugin tried to resolve main.scss's own runtime-relative @imports). This way there is zero
        shared PostCSS config between the Admin Panel and the storefront.
      */}
      <link rel="stylesheet" href="/css/admin-tailwind.generated.css" />
      <AdminShell>{children}</AdminShell>
    </>
  );
}
