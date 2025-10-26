import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from '@/context/AuthContext';
import { config } from '@fortawesome/fontawesome-svg-core';
import '@fortawesome/fontawesome-svg-core/styles.css'; // <-- load styles once, up-front
config.autoAddCss = false;

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Fyndr",
  description: "Dating app",
  icons: {
    icon: '/s.png'          // default icon
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head />
      <body className={`${geistSans?.variable ?? ''} ${geistMono?.variable ?? ''}`}>
         <AuthProvider>
        {children}
        </AuthProvider>
      </body>
    </html>
  );
}

