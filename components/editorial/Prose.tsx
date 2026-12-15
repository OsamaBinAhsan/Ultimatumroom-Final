import { renderMarkdown } from "@/lib/posts";

export default function Prose({ markdown, id }: { markdown: string; id?: string }) {
  return <div id={id} className="prose" data-quote-source dangerouslySetInnerHTML={{ __html: renderMarkdown(markdown) }} />;
}
