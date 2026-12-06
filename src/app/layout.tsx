import type { Metadata } from "next";
import "./styles.css";
import "./overrides.css";

export const metadata: Metadata = {
  title: "NEXUS — One workspace. Everything connected.",
  description: "A private personal workspace for money, work and the things you want to keep track of.",
};

const themeScript = `try{var p=JSON.parse(localStorage.getItem('nexus-settings-v1')||'{}');var t=p.theme||localStorage.getItem('nexus-theme')||'dark';var s=t==='system';document.documentElement.dataset.theme=s?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):t}catch(e){document.documentElement.dataset.theme='dark'}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head><body>{children}</body></html>;
}
