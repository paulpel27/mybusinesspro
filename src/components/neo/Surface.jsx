import { cn } from "@/lib/utils";

export default function Surface({ as: Tag = "div", inset = false, small = false, className, children, ...rest }) {
  const style = inset ? (small ? "neo-inset-sm" : "neo-inset") : small ? "neo-panel-sm" : "neo-panel";
  return (
    <Tag className={cn(style, className)} {...rest}>
      {children}
    </Tag>
  );
}