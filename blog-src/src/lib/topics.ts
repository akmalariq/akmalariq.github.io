export const topics = ["Data Engineering", "Business Automation", "Building in Public", "Tutorials & Resources"] as const;
type Topic = typeof topics[number];
export function topicFor(data: {category?: Topic; tags: string[]}): Topic {
  if (data.category) return data.category;
  if (data.tags.some(t => ["beginners", "cloudflare", "hosting"].includes(t))) return "Tutorials & Resources";
  return "Data Engineering";
}
