import type { Metadata, Viewport } from "next";
import { Montserrat, Poppins } from "next/font/google";
import { Assistant } from "@/components/assistant/assistant";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { Providers } from "@/components/site/providers";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "TurnOver · Rental decisions, in real numbers",
    template: "%s · TurnOver",
  },
  description:
    "TurnOver is a voice-powered rental investment assistant. Find an opportunity, see the cash flow behind it, and ask where a fixed budget is estimated to return the most.",
};

export const viewport: Viewport = {
  themeColor: "#131312",
};

/**
 * Runs before first paint. On a repeat visit in the same session, or on any
 * page other than the home page, the intro overlay is hidden straight away so
 * it never flashes. See src/components/home/intro.tsx.
 */
const introScript = `(function(){try{if(sessionStorage.getItem("turnover:intro")||location.pathname!=="/"||matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.setAttribute("data-intro","skip")}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${montserrat.variable} ${poppins.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <Providers>
          <a
            href="#main"
            className="btn btn-metal fixed left-4 top-4 z-[100] -translate-y-24 focus-visible:translate-y-0"
          >
            Skip to content
          </a>
          <SiteHeader />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <Assistant />
        </Providers>
      </body>
    </html>
  );
}
