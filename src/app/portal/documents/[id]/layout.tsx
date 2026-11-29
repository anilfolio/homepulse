export function generateStaticParams() {
  return [
    { id: "doc-1" },
    { id: "doc-2" },
    { id: "doc-3" },
    { id: "doc-4" },
    { id: "doc-5" },
    { id: "1" },
    { id: "2" },
    { id: "3" },
    { id: "cg-001" },
    { id: "pt-001" },
    { id: "c-1" },
    { id: "c-2" },
    { id: "c-3" },
  ];
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
