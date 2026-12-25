import katex from "katex";
import "katex/dist/katex.min.css";
export default function Formula({ value }: { value: string }) {
  try {
    const html = katex.renderToString(value, {
      throwOnError: true,
      trust: false,
      maxExpand: 200,
      maxSize: 6,
    });
    return <span className="math" dangerouslySetInnerHTML={{ __html: html }} />;
  } catch {
    return <span>{value}</span>;
  }
}
