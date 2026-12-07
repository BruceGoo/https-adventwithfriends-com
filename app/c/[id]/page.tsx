import DoorPage from "@/components/native/DoorPage";

// A shared calendar lives at /c/<id>, where <id> is a calendar created at
// runtime, so the static export builds one shell (dist/c/view/) and the
// Worker serves that shell for any /c/<id> request. The page itself is a
// client component that reads the id from the address bar.

// The root layout hands through children without a document, so this route
// renders its own <html> the way PageRenderer does for the static pages.
export function generateStaticParams() {
  return [{ id: "view" }];
}

export default function CalendarDoorRoute() {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex, nofollow" />
        <title>Your advent calendar — Online Advent Calendar</title>
        <meta
          name="description"
          content="Open today's door of a shared advent calendar."
        />
      </head>
      <body>
        <DoorPage />
      </body>
    </html>
  );
}
