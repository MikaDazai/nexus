import type { Metadata } from "next";
import "./styles.css";

export const metadata: Metadata = {
  title: "NEXUS — One workspace. Everything connected.",
  description: "A private personal workspace for money, work and the things you want to keep track of.",
};

const themeScript = `try{var t=localStorage.getItem('nexus-theme');var s=t==='system'||!t;document.documentElement.dataset.theme=s?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):t}catch(e){document.documentElement.dataset.theme='light'}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head><body>{children}</body></html>;
}
