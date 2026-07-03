export const metadata = {
  title: "Nova TV BFF",
  description: "Assembles the server-driven UI screen JSON for the Nova TV client.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
