import { redirect } from "next/navigation";

export default async function SlugCatchAllPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // Ignore system assets or static files
  if (
    slug.includes(".") ||
    ["admin", "superadmin", "login", "order", "bill", "track", "privacy", "api"].includes(slug)
  ) {
    redirect("/login");
  }

  // Automatically redirect any direct shop slug URL to /order/[slug]
  redirect(`/order/${slug}`);
}
