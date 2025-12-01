import type { Metadata } from "next";
import "../globals.css";

export const metadata: Metadata = {
  title: "Chat Widget",
  description: "Embeddable Chat Widget",
};

export default function WidgetLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="m-0 p-0 overflow-hidden w-full h-full">
      {children}
    </div>
  );
}

