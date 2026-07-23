export const metadata = { title: 'Umu Gwuanyi Oyi', description: 'Community heritage platform' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
