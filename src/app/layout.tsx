import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import "../../globals.css";
import { Toaster } from "react-hot-toast";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const mont = localFont({
  src: [
    {
      path: "../../public/fonts/Mont-Regular.otf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/Mont-SemiBold.otf",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../public/fonts/Mont-Bold.otf",
      weight: "700",
      style: "normal",
    },
    {
      path: "../../public/fonts/Mont-Black.otf",
      weight: "800",
      style: "normal",
    },
  ],
  variable: "--font-mont",
});

export const metadata: Metadata = {
  title: {
    default: "Durom's Touch Clinic — Online Healthcare in Nigeria",
    template: "%s | Durom's Touch Clinic",
  },
  description:
    "Book online consultations with a qualified doctor from anywhere in Nigeria. Fast appointments, secure medical records, and telehealth video calls — all in one place.",
  keywords: [
    "online doctor Nigeria",
    "book doctor appointment online",
    "telehealth Nigeria",
    "virtual consultation Nigeria",
    "Durom Touch Clinic",
    "online clinic Lagos",
    "medical consultation online",
  ],
  authors: [{ name: "Durom's Touch Clinic", url: "https://www.duromstouchclinic.com" }],
  creator: "Durom's Touch Clinic",
  metadataBase: new URL("https://www.duromstouchclinic.com"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: "https://www.duromstouchclinic.com",
    siteName: "Durom's Touch Clinic",
    title: "Durom's Touch Clinic — Online Healthcare in Nigeria",
    description:
      "Book online consultations with a qualified doctor from anywhere in Nigeria. Fast appointments, secure records, and telehealth video calls.",
    images: [
      {
        url: "/images/logo.png",
        width: 1200,
        height: 630,
        alt: "Durom's Touch Clinic",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Durom's Touch Clinic — Online Healthcare in Nigeria",
    description:
      "Book online consultations with a qualified doctor from anywhere in Nigeria.",
    images: ["/images/logo.png"],
  },
  icons: {
    icon: "/images/logo.png",
    apple: "/images/logo.png",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${mont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            duration: 5000,
            style: {
              width: "min(500px, 90vw)",
            },
          }}
        />
      </body>
    </html>
  );
}
