import Link from "next/link";
export default function NotFound() {
  return <div className="wrap empty"><h1>404</h1><p>Page introuvable · Page not found</p><Link href="/fr">Français</Link>{" · "}<Link href="/en">English</Link></div>;
}
