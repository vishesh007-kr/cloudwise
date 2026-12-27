import "./globals.css";

export const metadata = {
  title: "CloudWise",
  description: "A cloud service model and cost advisor for student projects.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
