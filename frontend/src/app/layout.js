import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import InteractiveDotGrid from "@/components/ui/InteractiveDotGrid";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "TestIT — Live Coding & Technical Interview Platform",
    template: "%s | TestIT",
  },
  description:
    "Run real-time technical interviews with a multi-language coding environment, HD video calling with screen sharing, and dedicated workspaces for candidates and examiners.",
  keywords: [
    "technical interview platform",
    "live coding interview",
    "online coding workspace",
    "video interview screen share",
    "candidate evaluation platform",
    "TestIT",
  ],
  authors: [{ name: "TestIT" }],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "/",
    title: "TestIT — Live Coding & Technical Interview Platform",
    description:
      "Multi-language coding platform CLI, HD video & screen sharing, and structured interview evaluation.",
    siteName: "TestIT",
  },
  twitter: {
    card: "summary_large_image",
    title: "TestIT — Live Coding & Technical Interview Platform",
    description:
      "Real-time coding sandbox, HD video calling with screen sharing, and role-based interview workspaces.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const SOFTWARE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "TestIT",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  description:
    "Live technical interview platform with a multi-language coding CLI, HD video & screen sharing, and structured evaluation.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="dark" className="dark">
      <body className="min-h-screen antialiased relative">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(SOFTWARE_JSON_LD) }}
        />
        <ThemeProvider>
          <InteractiveDotGrid />
          <div className="relative z-10 min-h-screen">
            <AuthProvider>{children}</AuthProvider>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
